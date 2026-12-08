import Liveness from '../models/Liveness.js';
import StudentCard from '../models/StudentCard.js';

export const getOnboarding = async (user) => {
  const [liveness, card] = await Promise.all([
    Liveness.exists({ user: user._id, status: 'passed' }),
    StudentCard.exists({ user: user._id, status: 'active' }),
  ]);

  const steps = [
    { key: 'profile', done: user.isProfileComplete() },
    { key: 'photo', done: Boolean(user.profilePhoto?.url) },
    { key: 'liveness', done: Boolean(liveness) },
    { key: 'card', done: Boolean(card) },
  ];
  return { steps, completed: steps.every((step) => step.done) };
};
