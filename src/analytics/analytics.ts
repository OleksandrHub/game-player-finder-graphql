import type { Types } from 'mongoose';
import { GameSessionModel, PreferenceModel, ReviewModel } from '../models/index.js';

const TIME_ZONE = 'Europe/Kyiv';
export const FAN_INTEREST = 4;

export interface GamePopularityRow {
  gameId: string;
  fans: number;
  averageInterest: number;
}

export interface GenrePopularityRow {
  genreId: string;
  gamesCount: number;
  preferencesCount: number;
  averageInterest: number;
}

export interface WeekdayActivityRow {
  weekday: number;
  sessionsCount: number;
  averageParticipants: number;
}

export interface RatedGameRow {
  gameId: string;
  averageRating: number;
  reviewsCount: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function popularGames(limit: number): Promise<GamePopularityRow[]> {
  const rows = await PreferenceModel.aggregate<{
    _id: Types.ObjectId;
    fans: number;
    average: number;
  }>([
    {
      $group: {
        _id: '$game',
        fans: { $sum: { $cond: [{ $gte: ['$interestLevel', FAN_INTEREST] }, 1, 0] } },
        average: { $avg: '$interestLevel' },
      },
    },
    { $match: { fans: { $gt: 0 } } },
    { $sort: { fans: -1, average: -1, _id: 1 } },
    { $limit: limit },
  ]);
  return rows.map((row) => ({
    gameId: row._id.toString(),
    fans: row.fans,
    averageInterest: round2(row.average),
  }));
}

export async function genrePopularity(): Promise<GenrePopularityRow[]> {
  const rows = await PreferenceModel.aggregate<{
    _id: Types.ObjectId;
    preferencesCount: number;
    gamesCount: number;
    average: number;
  }>([
    { $lookup: { from: 'games', localField: 'game', foreignField: '_id', as: 'gameDoc' } },
    { $unwind: '$gameDoc' },
    { $unwind: '$gameDoc.genres' },
    {
      $group: {
        _id: '$gameDoc.genres',
        preferencesCount: { $sum: 1 },
        games: { $addToSet: '$gameDoc._id' },
        average: { $avg: '$interestLevel' },
      },
    },
    {
      $project: {
        preferencesCount: 1,
        average: 1,
        gamesCount: { $size: '$games' },
      },
    },
    { $sort: { preferencesCount: -1, average: -1, _id: 1 } },
  ]);
  return rows.map((row) => ({
    genreId: row._id.toString(),
    gamesCount: row.gamesCount,
    preferencesCount: row.preferencesCount,
    averageInterest: round2(row.average),
  }));
}

export async function sessionsByWeekday(): Promise<WeekdayActivityRow[]> {
  const rows = await GameSessionModel.aggregate<{
    _id: number;
    sessionsCount: number;
    participants: number;
  }>([
    {
      $lookup: {
        from: 'participations',
        localField: '_id',
        foreignField: 'session',
        as: 'participations',
      },
    },
    {
      $group: {
        _id: { $isoDayOfWeek: { date: '$startsAt', timezone: TIME_ZONE } },
        sessionsCount: { $sum: 1 },
        participants: { $sum: { $size: '$participations' } },
      },
    },
  ]);
  const byDay = new Map(rows.map((row) => [row._id, row]));
  return Array.from({ length: 7 }, (_, index) => {
    const weekday = index + 1;
    const row = byDay.get(weekday);
    return {
      weekday,
      sessionsCount: row?.sessionsCount ?? 0,
      averageParticipants: row ? round2(row.participants / row.sessionsCount) : 0,
    };
  });
}

export async function topRatedGames(minReviews: number, limit: number): Promise<RatedGameRow[]> {
  const rows = await ReviewModel.aggregate<{
    _id: Types.ObjectId;
    average: number;
    reviewsCount: number;
  }>([
    { $group: { _id: '$game', average: { $avg: '$rating' }, reviewsCount: { $sum: 1 } } },
    { $match: { reviewsCount: { $gte: minReviews } } },
    { $sort: { average: -1, reviewsCount: -1, _id: 1 } },
    { $limit: limit },
  ]);
  return rows.map((row) => ({
    gameId: row._id.toString(),
    averageRating: round2(row.average),
    reviewsCount: row.reviewsCount,
  }));
}
