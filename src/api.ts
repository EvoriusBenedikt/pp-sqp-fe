import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000';

export interface HabitLog {
  id: number;
  habit_id: number;
  date: string;
  done: boolean;
  notes?: string;
}

export interface Habit {
  id: number;
  title: string;
  category: string;
  goal_id?: number;
  status: string;
  streak: number;
  logs: HabitLog[];
}

export interface Goal {
  id: number;
  title: string;
  target_date?: string;
}

export const api = {
  getHabits: async () => {
    const res = await axios.get<Habit[]>(`${API_URL}/habits/`);
    return res.data;
  },
  createHabit: async (data: { title: string; category: string }) => {
    const res = await axios.post<Habit>(`${API_URL}/habits/`, data);
    return res.data;
  },
  updateHabit: async (habitId: number, data: { title?: string; category?: string; status?: string }) => {
    const res = await axios.put<Habit>(`${API_URL}/habits/${habitId}`, data);
    return res.data;
  },
  deleteHabit: async (habitId: number) => {
    const res = await axios.delete(`${API_URL}/habits/${habitId}`);
    return res.data;
  },
  logHabit: async (habitId: number, date: string, done: boolean) => {
    const res = await axios.post<HabitLog>(`${API_URL}/habits/${habitId}/log`, {
      date,
      done
    });
    return res.data;
  },
  getGoals: async () => {
    const res = await axios.get<Goal[]>(`${API_URL}/goals/`);
    return res.data;
  },
  createGoal: async (data: { title: string; target_date?: string }) => {
    const res = await axios.post<Goal>(`${API_URL}/goals/`, data);
    return res.data;
  }
};
