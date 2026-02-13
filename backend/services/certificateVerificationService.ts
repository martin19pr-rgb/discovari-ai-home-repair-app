import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

export interface CertificateVerificationResult {
  success: boolean;
  confidence: number; // 0-100
  certificateType: string;
  licenseNumber: string | null;
  issuingBody: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  licensee: string | null;
  status: "valid" | "expired" | "suspicious" | "unable_to_verify";
  flags: string[];
  rawExtractedText: string;
  recommendations: string[];
}

/**
 * Extracts and validates certificate information using Claude's vision capabilities
 * Designed to work with uploaded certificate files
 */
export async function verifyCertificateImage(
  imageBase64: string,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" = "image/jpeg"
): Promise<CertificateVerificationResult> {
  try {
    console.log("[certificateVerification] Starting certificate analysis...");

    // Use Claude's vision API to analyze the certificate image
    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: `You are a certificate verification expert. Analyze this certificate image and extract the following information in JSON format:

{
  "certificateType": "Type of certificate (e.g., Electrician License, HVAC Certification, Plumber License, General Contractor License, etc.)",
  "licenseNumber": "License or certification number if visible",
  "issuingBody": "Organization or government body that issued the certificate",
  "licensee": "Name of the certificate holder",
  "issueDate": "Date issued (YYYY-MM-DD format)",
  "expiryDate": "Date expires (YYYY-MM-DD format if visible)",
  "status": "valid | expired | unclear",
  "flags": ["array of concerns or red flags, if any"],
  "confidence": 0-100,
  "extractedText": "Full text extracted from the certificate"
}

Be thorough and extract all visible information. If information is not visible, set it to null. For confidence, rate how clear and legitimate the certificate appears (100 = clearly authentic professional document, 0 = cannot verify).`,
            },
          ],
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    // Parse the response
    let parsedData;
    try {
      // Extract JSON from the response
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      parsedData = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error("[certificateVerification] Parse error:", parseError);
      return {
        success: false,
        confidence: 0,
        certificateType: "unknown",
        licenseNumber: null,
        issuingBody: null,
        issueDate: null,
        expiryDate: null,
        licensee: null,
        status: "unable_to_verify",
        flags: ["Failed to parse certificate data"],
        rawExtractedText: content.text,
        recommendations: [
          "Certificate could not be automatically verified. Please upload a clearer image.",
          "Manual verification may be required.",
        ],
      };
    }

    // Validate extracted data
    const result = validateCertificateData(parsedData);
    result.rawExtractedText = content.text;

    console.log("[certificateVerification] Analysis complete:", {
      confidence: result.confidence,
      status: result.status,
      flags: result.flags,
    });

    return result;
  } catch (error: any) {
    console.error("[certificateVerification] Error:", error);
    return {
      success: false,
      confidence: 0,
      certificateType: "unknown",
      licenseNumber: null,
      issuingBody: null,
      issueDate: null,
      expiryDate: null,
      licensee: null,
      status: "unable_to_verify",
      flags: ["Error processing certificate: " + error.message],
      rawExtractedText: "",
      recommendations: ["Please contact support for manual verification."],
    };
  }
}

/**
 * Validates and scores extracted certificate data
 */
function validateCertificateData(
  data: Record<string, any>
): CertificateVerificationResult {
  const flags: string[] = [];
  let confidenceScore = 100;
  let status: "valid" | "expired" | "suspicious" | "unable_to_verify" =
    "valid";

  // Check expiry date
  if (data.expiryDate) {
    const expiryDate = new Date(data.expiryDate);
    const now = new Date();

    if (expiryDate < now) {
      flags.push("Certificate has expired");
      status = "expired";
      confidenceScore -= 50; // Major reduction for expired cert
    } else {
      // Calculate days until expiry
      const daysUntilExpiry = Math.floor(
        (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilExpiry < 30) {
        flags.push(`Certificate expires in ${daysUntilExpiry} days`);
        confidenceScore -= 10;
      }
    }
  }

  // Check for required fields
  if (!data.licenseNumber) {
    flags.push("License number not found");
    confidenceScore -= 15;
  }

  if (!data.issuingBody) {
    flags.push("Issuing body not identified");
    confidenceScore -= 10;
  }

  if (!data.licensee) {
    flags.push("Certificate holder name not found");
    confidenceScore -= 15;
  }

  if (!data.certificateType || data.certificateType === "unknown") {
    flags.push("Certificate type could not be determined");
    confidenceScore -= 20;
  }

  // Check confidence from Claude
  const claudeConfidence = data.confidence || 50;
  if (claudeConfidence < 50) {
    flags.push("Low confidence in extracted data");
    status = "suspicious";
  }

  // Validate date formats
  if (data.issueDate && !isValidDate(data.issueDate)) {
    flags.push("Invalid issue date format");
    confidenceScore -= 5;
  }

  if (data.expiryDate && !isValidDate(data.expiryDate)) {
    flags.push("Invalid expiry date format");
    confidenceScore -= 5;
  }

  // Ensure confidence is between 0-100
  confidenceScore = Math.max(0, Math.min(100, confidenceScore));

  // Build recommendations
  const recommendations: string[] = [];
  if (confidenceScore > 80) {
    recommendations.push("✓ Certificate appears legitimate and clear");
    recommendations.push("Ready for verification in < 5 minutes");
  } else if (confidenceScore > 50) {
    recommendations.push("⚠ Certificate is readable but has some concerns");
    recommendations.push("Manual verification may be needed");
  } else {
    recommendations.push("✗ Certificate quality is poor or unclear");
    recommendations.push("Please resubmit with a clearer image");
  }

  return {
    success: confidenceScore > 50,
    confidence: Math.round(confidenceScore),
    certificateType: data.certificateType || "unknown",
    licenseNumber: data.licenseNumber || null,
    issuingBody: data.issuingBody || null,
    issueDate: data.issueDate || null,
    expiryDate: data.expiryDate || null,
    licensee: data.licensee || null,
    status: status,
    flags: flags,
    rawExtractedText: "",
    recommendations: recommendations,
  };
}

/**
 * Validates if a string is a valid date
 */
function isValidDate(dateString: string): boolean {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * Compares certificate information with resume/CV data
 */
export function compareWithResume(
  certificateData: CertificateVerificationResult,
  resumeText: string
): { match: boolean; confidence: number; issues: string[] } {
  const issues: string[] = [];
  let matchScore = 100;

  // Check if license holder name appears in resume
  if (certificateData.licensee && resumeText) {
    const resumeLower = resumeText.toLowerCase();
    const licenseeLower = certificateData.licensee.toLowerCase();

    const nameWords = licenseeLower.split(/\s+/);
    let wordsFound = 0;

    for (const word of nameWords) {
      if (word.length > 2 && resumeLower.includes(word)) {
        wordsFound++;
      }
    }

    const matchPercentage = (wordsFound / Math.max(nameWords.length, 1)) * 100;
    if (matchPercentage < 50) {
      issues.push(
        "Certificate holder name does not match resume significantly"
      );
      matchScore -= 30;
    }
  }

  // Check if license number appears in resume
  if (certificateData.licenseNumber && resumeText) {
    if (!resumeText.includes(certificateData.licenseNumber)) {
      issues.push("License number not found in resume");
      matchScore -= 15;
    }
  }

  // Check if certificate type matches resume specializations
  if (certificateData.certificateType && resumeText) {
    const certType = certificateData.certificateType.toLowerCase();
    if (!resumeText.toLowerCase().includes(certType)) {
      // Try alternate names
      const alternates =
        getAlternateNameForTradeType(certificateData.certificateType);
      let found = false;
      for (const alt of alternates) {
        if (resumeText.toLowerCase().includes(alt.toLowerCase())) {
          found = true;
          break;
        }
      }

      if (!found) {
        issues.push("Certificate specialty not mentioned in resume");
        matchScore -= 20;
      }
    }
  }

  matchScore = Math.max(0, Math.min(100, matchScore));

  return {
    match: matchScore > 60,
    confidence: Math.round(matchScore),
    issues: issues,
  };
}

/**
 * Gets alternate names for trade types for better matching
 */
function getAlternateNameForTradeType(tradeType: string): string[] {
  const alternates: Record<string, string[]> = {
    electrician: ["electrical", "electric", "wiring"],
    plumber: ["plumbing", "pipe", "pipes"],
    hvac: ["heating", "cooling", "air conditioning", "ac"],
    carpenter: ["carpentry", "woodworking", "framing"],
    roofer: ["roofing", "roof"],
    general: ["general contractor", "construction"],
    mason: ["masonry", "brick", "concrete"],
    painter: ["painting", "paint"],
  };

  const key = Object.keys(alternates).find((k) =>
    tradeType.toLowerCase().includes(k)
  );
  return key ? alternates[key] : [];
}

/**
 * Rapid verification system - checks certificate against known patterns
 */
export function rapidVerifyTradeLicense(
  licenseNumber: string,
  issueDate: string | null,
  expiryDate: string | null,
  tradeType: string
): { isValid: boolean; timeToVerify: number; trustScore: number } {
  let trustScore = 100;
  const validationErrors: string[] = [];

  // Validate license number format based on trade type
  const formatValid = validateLicenseFormat(licenseNumber, tradeType);
  if (!formatValid) {
    trustScore -= 20;
    validationErrors.push("License number format does not match known pattern");
  }

  // Check date validity
  if (issueDate && expiryDate) {
    const issue = new Date(issueDate);
    const expiry = new Date(expiryDate);

    if (expiry <= issue) {
      trustScore -= 30;
      validationErrors.push("Expiry date is before or equal to issue date");
    }

    const duration = (expiry.getTime() - issue.getTime()) / (1000 * 60 * 60 * 24 * 365);
    if (duration > 10 || duration < 1) {
      trustScore -= 15;
      validationErrors.push("Certificate validity period seems unusual");
    }
  }

  // Check if expired
  if (expiryDate) {
    const expiry = new Date(expiryDate);
    if (expiry < new Date()) {
      trustScore = 0;
      validationErrors.push("Certificate has expired");
    }
  }

  trustScore = Math.max(0, Math.min(100, trustScore));

  // Time estimate based on trust score
  let timeToVerify = 5; // minutes
  if (trustScore < 60) {
    timeToVerify = 15; // Needs manual review
  } else if (trustScore >= 90) {
    timeToVerify = 1; // Can verify instantly
  }

  return {
    isValid: trustScore > 60,
    timeToVerify: timeToVerify,
    trustScore: Math.round(trustScore),
  };
}

/**
 * Validates license number format based on trade type and state
 */
function validateLicenseFormat(licenseNumber: string, tradeType: string): boolean {
  if (!licenseNumber || licenseNumber.length < 3) {
    return false;
  }

  // Basic alphanumeric check
  if (!/^[A-Z0-9\-#]{3,20}$/.test(licenseNumber)) {
    return false;
  }

  // Trade-specific patterns
  const patterns: Record<string, RegExp[]> = {
    electrician: [/^[A-Z]{2}\d{5,8}$/, /^EL\d+$/, /^\d{6,10}$/],
    plumber: [/^[A-Z]{2}\d{5,8}$/, /^PL\d+$/, /^\d{6,10}$/],
    hvac: [/^[A-Z]{2}\d{5,8}$/, /^HV\d+$/, /^\d{6,10}$/],
    carpenter: [/^[A-Z]{2}\d{5,8}$/, /^CRP\d+$/, /^\d{6,10}$/],
    general: [/^[A-Z]{2}\d{5,8}$/, /^GC\d+$/, /^\d{6,10}$/],
  };

  const key = Object.keys(patterns).find((k) =>
    tradeType.toLowerCase().includes(k)
  );
  if (!key) {
    return true; // Unknown trade type, just accept valid format
  }

  return patterns[key].some((pattern) => pattern.test(licenseNumber));
}
