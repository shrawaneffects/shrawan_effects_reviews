export type SupportedLocale = 'en';

export interface ReviewMessages {
  readonly heading: string;
  readonly description: string;
  readonly serviceLabel: string;
  readonly servicePlaceholder: string;
  readonly serviceRequiredError: string;
  readonly generateButton: string;
  readonly generatingLabel: string;
  readonly reviewLabel: string;
  readonly reviewHelper: string;
  readonly editButton: string;
  readonly copyButton: string;
  readonly copiedMessage: string;
  readonly copyEmptyError: string;
  readonly copyFailedError: string;
  readonly googleReviewButton: string;
  readonly googleReviewMissingError: string;
  readonly regenerateButton: string;
  readonly pasteHint: string;
  readonly backToWebsiteLabel: string;
}

const MESSAGES: Record<SupportedLocale, ReviewMessages> = {
  en: {
    heading: 'Share Your Experience',
    description:
      "Thank you for choosing Shrawan Effects. We'd appreciate your honest feedback.",
    serviceLabel: 'Select Your Service',
    servicePlaceholder: 'Choose a service...',
    serviceRequiredError: 'Please select the service you received.',
    generateButton: 'Generate Review',
    generatingLabel: 'Drafting your review suggestion...',
    reviewLabel: 'Your Review',
    reviewHelper:
      'Review and edit the draft below so it reflects your genuine experience before pasting it on Google.',
    editButton: 'Edit Review',
    copyButton: 'Copy Review',
    copiedMessage: 'Review copied!',
    copyEmptyError: 'Please write or generate a review before copying.',
    copyFailedError:
      'Unable to copy automatically. Please select the text and copy it manually.',
    googleReviewButton: 'Google Review',
    googleReviewMissingError:
      'Google Review link is currently unavailable. Please try again later.',
    regenerateButton: 'Regenerate',
    pasteHint:
      'Step 1: Copy your edited review. Step 2: Open Google Review and paste your honest feedback there.',
    backToWebsiteLabel: 'Visit shrawaneffects.com',
  },
};

export function getMessages(locale: SupportedLocale = 'en'): ReviewMessages {
  return MESSAGES[locale];
}
