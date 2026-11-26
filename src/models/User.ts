import { Schema, model, type InferSchemaType, type Types } from 'mongoose';
import { hashPassword } from '../auth/password.js';

export const MIN_PASSWORD_LENGTH = 8;

const refreshTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    nickname: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Некоректна адреса електронної пошти'],
    },
    passwordHash: {
      type: String,
      required: [
        function (this: { $locals: { password?: string } }) {
          return this.$locals.password === undefined;
        },
        'Пароль обовʼязковий',
      ],
      select: false,
    },
    refreshTokens: { type: [refreshTokenSchema], default: [], select: false },
    city: { type: String, trim: true, maxlength: 60 },
    languages: { type: [String], default: [] },
  },
  { timestamps: true },
);

userSchema.virtual('password').set(function (
  this: { $locals: { password?: string } },
  value: string,
) {
  this.$locals.password = value;
});

userSchema.pre('validate', function () {
  const plain = this.$locals.password as string | undefined;
  if (plain !== undefined && plain.length < MIN_PASSWORD_LENGTH) {
    this.invalidate('password', `Пароль має містити щонайменше ${MIN_PASSWORD_LENGTH} символів`);
  }
});

userSchema.pre('save', async function () {
  const plain = this.$locals.password as string | undefined;
  if (plain !== undefined) {
    this.passwordHash = await hashPassword(plain);
    delete this.$locals.password;
  }
});

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const UserModel = model('User', userSchema);
