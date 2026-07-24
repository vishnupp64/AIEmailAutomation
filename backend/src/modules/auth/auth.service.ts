import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { authRepository } from './auth.repository.js';

const tokenFor = (user: { id: string; email: string }) => jwt.sign({ id: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
const publicUser = ({ passwordHash: _, ...user }: { passwordHash: string; [key: string]: unknown }) => user;
export const authService = {
  async register(input: { name: string; email: string; password: string }) {
    if (await authRepository.findByEmail(input.email)) throw new AppError(409, 'Email already registered');
    const user = await authRepository.create({ name: input.name, email: input.email.toLowerCase(), passwordHash: await bcrypt.hash(input.password, 12) });
    return { user: publicUser(user), token: tokenFor(user) };
  },
  async login(input: { email: string; password: string }) {
    const user = await authRepository.findByEmail(input.email.toLowerCase());
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw new AppError(401, 'Invalid email or password');
    return { user: publicUser(user), token: tokenFor(user) };
  }
};
