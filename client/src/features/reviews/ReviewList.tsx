import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { describeError } from '@/api/describeError';
import { DeleteReviewDocument } from '@/api/reviews';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { Button, Stars } from '@/components/ui';
import type { ReviewItemFragment } from '@/gql/graphql';
import { ReviewForm } from './ReviewForm';

type ReviewListProps = {
  reviews: ReadonlyArray<ReviewItemFragment>;
  gameId: string;
  showSession?: boolean;
  empty: string;
};

export function ReviewList({ reviews, gameId, showSession = true, empty }: ReviewListProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleteReview, { loading }] = useMutation(DeleteReviewDocument, {
    refetchQueries: 'active',
  });

  if (reviews.length === 0) {
    return <p className="profile-meta">{empty}</p>;
  }
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });

  const remove = async (id: string) => {
    try {
      await deleteReview({ variables: { id } });
      toast.success(t('reviews.deleted'));
    } catch (error) {
      toast.error(describeError(t, error));
    } finally {
      setConfirming(null);
    }
  };

  return (
    <ul className="review-list">
      {reviews.map((review) => {
        const own = review.author.id === user?.id;
        return (
          <li key={review.id} className={own ? 'review-item review-own-item' : 'review-item'}>
            <div className="review-head">
              <Link className="participant" to={`/players/${review.author.id}`}>
                <span className="avatar" aria-hidden="true">
                  {review.author.nickname.slice(0, 2).toUpperCase()}
                </span>
                <span className="participant-name">
                  {review.author.nickname}
                  {own ? <small className="review-you">{t('reviews.you')}</small> : null}
                </span>
              </Link>
              <Stars
                value={review.rating}
                label={t('reviews.ratingLabel', { value: review.rating })}
              />
              <span className="review-date">{date.format(new Date(review.createdAt))}</span>
            </div>
            {editing === review.id ? (
              <ReviewForm compact gameId={gameId} review={review} onDone={() => setEditing(null)} />
            ) : (
              <>
                {review.text ? <p className="review-body">{review.text}</p> : null}
                {showSession && review.session ? (
                  <Link className="review-session" to={`/sessions/${review.session.id}`}>
                    {t('reviews.afterSession', { title: review.session.title })}
                  </Link>
                ) : null}
                {own ? (
                  <div className="review-actions">
                    {confirming === review.id ? (
                      <>
                        <span className="profile-meta">{t('reviews.deleteConfirm')}</span>
                        <Button
                          variant="secondary"
                          className="btn-sm"
                          disabled={loading}
                          onClick={() => void remove(review.id)}
                        >
                          {t('reviews.delete')}
                        </Button>
                        <Button
                          variant="ghost"
                          className="btn-sm"
                          onClick={() => setConfirming(null)}
                        >
                          {t('common.cancel')}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          className="btn-sm"
                          onClick={() => setEditing(review.id)}
                        >
                          {t('reviews.edit')}
                        </Button>
                        <Button
                          variant="ghost"
                          className="btn-sm"
                          onClick={() => setConfirming(review.id)}
                        >
                          {t('reviews.delete')}
                        </Button>
                      </>
                    )}
                  </div>
                ) : null}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
