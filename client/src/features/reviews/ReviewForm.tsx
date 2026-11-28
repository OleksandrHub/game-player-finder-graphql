import { useMutation } from '@apollo/client/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { describeError } from '@/api/describeError';
import { AddReviewDocument } from '@/api/reviews';
import { useToast } from '@/components/ToastProvider';
import { Button, StarInput } from '@/components/ui';

type ReviewFormProps = {
  gameId: string;
  sessionId?: string;
  onDone?: () => void;
  compact?: boolean;
};

const MAX_TEXT = 1000;

export function ReviewForm({ gameId, sessionId, onDone, compact = false }: ReviewFormProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [rating, setRating] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [addReview, { loading }] = useMutation(AddReviewDocument, {
    refetchQueries: 'active',
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (rating === null) {
      setError(t('reviews.ratingRequired'));
      return;
    }
    try {
      await addReview({
        variables: {
          input: { gameId, sessionId, rating, text: text.trim() || undefined },
        },
      });
      toast.success(t('reviews.saved'));
      onDone?.();
    } catch (caught) {
      toast.error(describeError(t, caught));
    }
  };

  return (
    <form
      className={compact ? 'review-form review-form-compact' : 'review-form'}
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <div className="review-form-rating">
        <span className="filters-caption">{t('reviews.yourRating')}</span>
        <StarInput
          value={rating}
          label={t('reviews.yourRating')}
          onChange={(value) => {
            setRating(value);
            setError(null);
          }}
        />
        {error ? <span className="field-error">{error}</span> : null}
      </div>
      <label className="field">
        {t('reviews.text')}
        <textarea
          className="field-input field-textarea review-text"
          maxLength={MAX_TEXT}
          placeholder={t('reviews.placeholder')}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="profile-actions">
        <Button type="submit" disabled={loading}>
          {loading ? t('auth.submitting') : t('reviews.submit')}
        </Button>
        {onDone ? (
          <Button variant="ghost" onClick={onDone} disabled={loading}>
            {t('common.cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
