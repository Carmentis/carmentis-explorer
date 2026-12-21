import { KeyAttestationJwt, X509 } from "@cmts-dev/carmentis-sdk-core"
import { SdJwt, IdentifierParser, JwkParser } from "@cmts-dev/carmentis-sdk-vc"
import type { OrganizationCertificateDto } from "@/indexer-sdk/model"

export const KEY_ATTESTATION_JWT = "KEY_ATTESTATION_JWT"
export const LEGACY_JWT = "LEGACY_JWT"

export interface X509ChainEntry {
    subject: string
    subjectName: string
    issuer: string
    issuerName: string
    notBefore: Date
    notAfter: Date
    serialNumber: string
    selfSigned: boolean
}

export interface OrganizationCertificateView {
    kind: "key-attestation" | "legacy"
    microblockHash: string
    microblockHeight: number
    sectionIndex: number
    /** Public key attested by a KEY_ATTESTATION_JWT */
    attestedKey?: string
    issuedOn?: Date | null
    notBefore?: Date | null
    expiresOn?: Date | null
    /** undefined when the signature is not checked (legacy format) */
    signatureValid?: boolean
    /** Leaf certificate first */
    chain: X509ChainEntry[]
    /** Set when the certificate could not be decoded */
    error?: string
}

/**
 * Decodes a certificate returned by the indexer, in the current KEY_ATTESTATION_JWT format
 * or in the legacy format (SD-JWT issued by a did:jwk carrying an x5c chain).
 * Never throws: a certificate that cannot be decoded is returned with an `error`.
 */
export async function decodeOrganizationCertificate(
    dto: OrganizationCertificateDto,
): Promise<OrganizationCertificateView> {
    // an indexer older than the 'type' field only returns legacy certificates
    const isKeyAttestation = dto.type === KEY_ATTESTATION_JWT
    const view: OrganizationCertificateView = {
        kind: isKeyAttestation ? "key-attestation" : "legacy",
        microblockHash: dto.microblockHash,
        microblockHeight: dto.microblockHeight,
        sectionIndex: dto.sectionIndex,
        chain: [],
    }
    try {
        if (isKeyAttestation) {
            const attestation = await new KeyAttestationJwt(dto.jwt).decode()
            view.attestedKey = attestation.subject
            view.issuedOn = attestation.info.issuedOn
            view.notBefore = attestation.info.notBefore
            view.expiresOn = attestation.info.expiresOn
            view.signatureValid = attestation.signatureValid
            view.chain = await decodeChain(attestation.x5c)
        } else {
            view.chain = await decodeChain(await getLegacyX5c(dto.jwt))
        }
    } catch (error) {
        view.error = (error as Error).message
    }
    return view
}

async function getLegacyX5c(jwt: string): Promise<string[]> {
    const issuer = await new SdJwt(jwt).getIssuer()
    const issuerId = IdentifierParser.parse(issuer)
    if (issuerId.type !== "did" || issuerId.method !== "jwk") {
        throw new Error(`unsupported issuer identifier: ${issuer}`)
    }
    const jwk = JwkParser.parse(issuerId.value)
    if (!jwk.x5c) {
        throw new Error("the issuer key carries no certificate chain")
    }
    return jwk.x5c
}

async function decodeChain(x5c: string[]): Promise<X509ChainEntry[]> {
    const chain: X509ChainEntry[] = []
    for (const cert of X509.fromX5c(x5c)) {
        const info = await cert.getInformation()
        const subject = cert.getSubject()
        const issuer = cert.getIssuer()
        chain.push({
            subject,
            subjectName: commonName(subject),
            issuer,
            issuerName: commonName(issuer),
            notBefore: new Date(info.notBefore),
            notAfter: new Date(info.notAfter),
            serialNumber: info.serialNumber,
            selfSigned: info.selfSigned,
        })
    }
    return chain
}

/** Short display name of a distinguished name: its CN, else its O, else the whole DN */
function commonName(dn: string) {
    const match = /(?:^|,)\s*CN=([^,]+)/i.exec(dn) ?? /(?:^|,)\s*O=([^,]+)/i.exec(dn)
    return match ? match[1].trim() : dn
}
