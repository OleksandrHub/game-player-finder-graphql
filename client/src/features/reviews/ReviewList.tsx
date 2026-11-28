import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Stars } from '@/components/ui';
import type { ReviewItemFragment } from '@/gql/graphql';

type ReviewListProps = {
  reviews: ReadonlyArray<ReviewItemFragment>;
  showSession?: boolean;
  empty: string;
};

export function ReviewList({ reviews, showSession = true, empty }: ReviewListProps) {
  const { t, i18n } = useTranslation();
  if (reviews.length === 0) {
    return <p className="profile-meta">{empty}</p>;
  }
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  return (
    <ul className="review-list">
      {reviews.map((review) => (
        <li key={review.id} className="review-item">
          <div className="review-head">
            <Link className="participant" to={`/players/${review.author.id}`}>
              <span className="avatar" aria-hidden="true">
                {review.author.nickname.slice(0, 2).toUpperCase()}
              </span>
              <span className="participant-name">{review.author.nickname}</span>
            </Link>
            <Stars
              value={review.rating}
              label={t('reviews.ratingLabel', { value: review.rating })}
            />
            <span className="review-date">{date.format(new Date(review.createdAt))}</span>
          </div>
          {review.text ? <p className="review-body">{review.text}</p> : null}
          {showSession && review.session ? (
            <Link className="review-session" to={`/sessions/${review.session.id}`}>
              {t('reviews.afterSession', { title: review.session.title })}
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
