'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { getMessages } from '@/config/i18n';
import { SERVICE_CATEGORIES } from '@/config/services';
import { SITE_CONFIG } from '@/config/site';
import { requestReviewSuggestion, ReviewApiError } from '@/lib/api';
import { copyToClipboard } from '@/lib/clipboard';
import { validateReviewText, validateSelectedService } from '@/lib/validation';

const COPY_FEEDBACK_MS = 2500;
const REGENERATE_COOLDOWN_MS = 3000;

export function ReviewGenerator() {
  const messages = getMessages('en');

  const selectId = useId();
  const selectErrorId = useId();
  const textareaId = useId();
  const textareaHelpId = useId();

  const selectRef = useRef<HTMLSelectElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastCopyStatusRef = useRef<string>('');
  const announceTimerRef = useRef<number | null>(null);

  const [selectedService, setSelectedService] = useState<string>('');
  const [selectTouched, setSelectTouched] = useState<boolean>(false);
  const [selectError, setSelectError] = useState<string | null>(null);
  const [ariaLiveError, setAriaLiveError] = useState<string>('');

  const [generatedReview, setGeneratedReview] = useState<string>('');
  const [hasGenerated, setHasGenerated] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [copyStatus, setCopyStatus] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);

  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [isCoolingDown, setIsCoolingDown] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (announceTimerRef.current !== null) {
        window.clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cooldownUntil <= Date.now()) {
      setIsCoolingDown(false);
      return;
    }
    setIsCoolingDown(true);
    const remaining = cooldownUntil - Date.now();
    const timer = window.setTimeout(() => setIsCoolingDown(false), remaining);
    return () => window.clearTimeout(timer);
  }, [cooldownUntil]);

  function scheduleErrorAnnouncement(message: string) {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAriaLiveError('');
    announceTimerRef.current = window.setTimeout(() => {
      setAriaLiveError(message);
    }, 500);
  }

  function clearErrorAnnouncement() {
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAriaLiveError('');
  }

  function handleServiceChange(value: string) {
    setSelectedService(value);
    setApiError(null);
    const check = validateSelectedService(value);
    if (check.valid) {
      setSelectError(null);
      clearErrorAnnouncement();
    } else if (selectTouched) {
      setSelectError(check.error);
    }
  }

  function handleServiceBlur() {
    if (!selectTouched) return;
    const check = validateSelectedService(selectedService);
    if (!check.valid && check.error) {
      setSelectError(check.error);
      scheduleErrorAnnouncement(`${messages.serviceLabel}: ${check.error}`);
    } else {
      setSelectError(null);
      clearErrorAnnouncement();
    }
  }

  async function runGeneration(isRegenerate: boolean) {
    const check = validateSelectedService(selectedService);
    if (!check.valid) {
      setSelectTouched(true);
      const errMsg = check.error ?? messages.serviceRequiredError;
      setSelectError(errMsg);
      selectRef.current?.focus();
      return;
    }

    if (isGenerating || (isRegenerate && isCoolingDown)) {
      return;
    }

    setSelectError(null);
    clearErrorAnnouncement();
    setApiError(null);
    setCopyStatus(null);
    setIsGenerating(true);

    try {
      const result = await requestReviewSuggestion(check.service, {
        previousReview: isRegenerate ? generatedReview : undefined,
      });
      setGeneratedReview(result.review);
      setHasGenerated(true);
      setCooldownUntil(Date.now() + REGENERATE_COOLDOWN_MS);
    } catch (err) {
      if (err instanceof ReviewApiError) {
        setApiError(err.message);
      } else {
        setApiError(
          'Unable to generate a review suggestion right now. Please try again.'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSelectTouched(true);
    await runGeneration(false);
  }

  function handleEditReview() {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }

  function showCopyFeedback(rawMessage: string, tone: 'success' | 'error') {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    // VoiceOver skips repeated identical live-region strings unless differentiated
    let message = rawMessage;
    if (message === lastCopyStatusRef.current) {
      message = `${message}\u00A0`;
    }
    lastCopyStatusRef.current = message;

    setCopyStatus(null);
    window.requestAnimationFrame(() => {
      setCopyStatus({ text: message, tone });
    });

    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus(null);
    }, COPY_FEEDBACK_MS);
  }

  async function handleCopyReview() {
    const reviewCheck = validateReviewText(generatedReview);
    if (!reviewCheck.valid) {
      showCopyFeedback(messages.copyEmptyError, 'error');
      textareaRef.current?.focus();
      return;
    }

    const ok = await copyToClipboard(reviewCheck.text);
    if (ok) {
      showCopyFeedback(messages.copiedMessage, 'success');
    } else {
      showCopyFeedback(messages.copyFailedError, 'error');
    }
  }

  const isSelectInvalid = Boolean(selectError);
  const googleUrlAvailable =
    typeof SITE_CONFIG.googleReviewUrl === 'string' &&
    SITE_CONFIG.googleReviewUrl.startsWith('https://');

  return (
    <>
      <main className="page-shell">
        <header className="brand-header">
          <p className="brand-name">{SITE_CONFIG.businessName}</p>
          <p className="brand-subtitle">{SITE_CONFIG.businessSubtitle}</p>
        </header>

        <section className="intro-block" aria-labelledby="page-heading">
          <h1 id="page-heading" className="page-heading">
            {messages.heading}
          </h1>
          <p className="page-description">{messages.description}</p>
        </section>

        <form onSubmit={handleFormSubmit} noValidate>
          <div className="field-group">
            <label htmlFor={selectId} className="field-label">
              {messages.serviceLabel}
            </label>
            <select
              ref={selectRef}
              id={selectId}
              name="service"
              required
              value={selectedService}
              data-error={selectErrorId}
              aria-invalid={isSelectInvalid ? 'true' : 'false'}
              aria-describedby={isSelectInvalid ? selectErrorId : undefined}
              className={`select-control${
                isSelectInvalid ? ' user-invalid-fallback' : ''
              }`}
              onChange={(e) => {
                setSelectTouched(true);
                handleServiceChange(e.target.value);
              }}
              onBlur={handleServiceBlur}
            >
              <option value="" disabled>
                {messages.servicePlaceholder}
              </option>
              {SERVICE_CATEGORIES.map((category) => (
                <optgroup key={category.id} label={category.label}>
                  {category.services.map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div
              id={selectErrorId}
              className="field-error"
              data-visible={isSelectInvalid ? 'true' : 'false'}
            >
              {selectError ?? messages.serviceRequiredError}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={isGenerating}
          >
            {isGenerating ? messages.generatingLabel : messages.generateButton}
          </button>

          {isGenerating && (
            <div className="loading-row">
              <progress
                aria-label={messages.generatingLabel}
                className="loading-spinner"
              />
              <span>{messages.generatingLabel}</span>
            </div>
          )}

          {apiError && (
            <div className="alert-box alert-error" role="alert">
              {apiError}
            </div>
          )}
        </form>

        {hasGenerated && (
          <section
            className="review-section"
            aria-labelledby="generated-review-heading"
          >
            <h2 id="generated-review-heading" className="visually-hidden">
              {messages.reviewLabel}
            </h2>

            <div className="field-group">
              <label htmlFor={textareaId} className="field-label">
                {messages.reviewLabel}
              </label>
              <p id={textareaHelpId} className="field-helper">
                {messages.reviewHelper}
              </p>
              <textarea
                ref={textareaRef}
                id={textareaId}
                name="review"
                rows={4}
                value={generatedReview}
                aria-describedby={textareaHelpId}
                className="textarea-control"
                onChange={(e) => {
                  setGeneratedReview(e.target.value);
                  if (copyStatus?.tone === 'error') {
                    setCopyStatus(null);
                  }
                }}
              />
            </div>

            <div className="action-grid">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleEditReview}
              >
                {messages.editButton}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopyReview}
              >
                {messages.copyButton}
              </button>

              {googleUrlAvailable ? (
                <a
                  href={SITE_CONFIG.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  {messages.googleReviewButton}
                </a>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setApiError(messages.googleReviewMissingError)
                  }
                >
                  {messages.googleReviewButton}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                disabled={isGenerating || isCoolingDown}
                onClick={() => void runGeneration(true)}
              >
                {messages.regenerateButton}
              </button>
            </div>

            <div
              role="status"
              className="status-message"
              data-visible={copyStatus ? 'true' : 'false'}
              data-tone={copyStatus?.tone ?? 'success'}
            >
              {copyStatus?.text ?? ''}
            </div>

            <p className="paste-hint">{messages.pasteHint}</p>
          </section>
        )}

        <div aria-live="polite" className="visually-hidden">
          {ariaLiveError}
        </div>
      </main>

      <footer className="site-footer">
        <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.businessName}</span>
        <a href={SITE_CONFIG.officialWebsiteUrl} className="footer-link">
          {messages.backToWebsiteLabel}
        </a>
      </footer>
    </>
  );
}
