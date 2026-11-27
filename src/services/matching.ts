import { Types } from 'mongoose';
import {
  GameSessionModel,
  ParticipationModel,
  PreferenceModel,
  type UserDoc,
} from '../models/index.js';
import { cosineSimilarity, sharedKeys, type InterestVector } from './similarity.js';

export const INTEREST_WEIGHT = 0.7;
export const SOCIAL_WEIGHT = 0.3;

export interface SimilarPlayerResult {
  userId: string;
  score: number;
  sharedGameIds: string[];
}

export interface RecommendedSessionResult {
  sessionId: string;
  score: number;
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export async function loadVectors(userIds: string[]): Promise<Map<string, Map<string, number>>> {
  const vectors = new Map<string, Map<string, number>>();
  if (userIds.length === 0) {
    return vectors;
  }
  const preferences = await PreferenceModel.find({ user: { $in: userIds } });
  for (const preference of preferences) {
    const key = preference.user.toString();
    const vector = vectors.get(key) ?? new Map<string, number>();
    vector.set(preference.game.toString(), preference.interestLevel);
    vectors.set(key, vector);
  }
  return vectors;
}

export async function findSimilarPlayers(
  userId: string,
  limit = 5,
): Promise<SimilarPlayerResult[]> {
  const own = (await loadVectors([userId])).get(userId);
  if (!own || own.size === 0) {
    return [];
  }
  const candidateIds = (
    await PreferenceModel.distinct('user', {
      game: { $in: [...own.keys()] },
      user: { $ne: new Types.ObjectId(userId) },
    })
  ).map((id) => id.toString());
  const candidates = await loadVectors(candidateIds);
  const results: SimilarPlayerResult[] = [];
  for (const [candidateId, vector] of candidates) {
    const score = cosineSimilarity(own, vector);
    if (score > 0) {
      results.push({
        userId: candidateId,
        score: round4(score),
        sharedGameIds: sharedKeys(own, vector),
      });
    }
  }
  return results
    .sort((a, b) => b.score - a.score || b.sharedGameIds.length - a.sharedGameIds.length)
    .slice(0, limit);
}

export async function recommendSessions(
  user: UserDoc,
  limit = 5,
): Promise<RecommendedSessionResult[]> {
  const userId = user._id.toString();
  const own: InterestVector | undefined = (await loadVectors([userId])).get(userId);
  if (!own || own.size === 0) {
    return [];
  }
  const joinedSessionIds = await ParticipationModel.distinct('session', { user: user._id });
  const sessions = await GameSessionModel.find({
    startsAt: { $gte: new Date() },
    game: { $in: [...own.keys()].map((id) => new Types.ObjectId(id)) },
    _id: { $nin: joinedSessionIds },
  }).and([user.city ? { $or: [{ format: 'ONLINE' }, { city: user.city }] } : { format: 'ONLINE' }]);
  if (sessions.length === 0) {
    return [];
  }
  const participations = await ParticipationModel.find({
    session: { $in: sessions.map((session) => session._id) },
  });
  const participantsOf = new Map<string, string[]>();
  for (const participation of participations) {
    const key = participation.session.toString();
    participantsOf.set(key, [...(participantsOf.get(key) ?? []), participation.user.toString()]);
  }
  const vectors = await loadVectors([
    ...new Set(participations.map((item) => item.user.toString())),
  ]);
  const ranked: (RecommendedSessionResult & { startsAt: number })[] = [];
  for (const session of sessions) {
    const participants = participantsOf.get(session._id.toString()) ?? [];
    if (participants.length >= session.maxPlayers) {
      continue;
    }
    const similarities = participants.map((id) =>
      cosineSimilarity(own, vectors.get(id) ?? new Map()),
    );
    const social =
      similarities.length > 0
        ? similarities.reduce((sum, value) => sum + value, 0) / similarities.length
        : 0;
    const interest = (own.get(session.game.toString()) ?? 0) / 5;
    ranked.push({
      sessionId: session._id.toString(),
      score: round4(INTEREST_WEIGHT * interest + SOCIAL_WEIGHT * social),
      startsAt: session.startsAt.getTime(),
    });
  }
  return ranked
    .sort((a, b) => b.score - a.score || a.startsAt - b.startsAt)
    .slice(0, limit)
    .map(({ sessionId, score }) => ({ sessionId, score }));
}
