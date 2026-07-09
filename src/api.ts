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

export interface MetricLog {
  id: number;
  goal_id: number;
  date: string;
  value: number;
}

export interface Goal {
  id: number;
  title: string;
  goal_type: string;
  target_date?: string;
  target_value?: number;
  start_value?: number;
  unit?: string;
  target_count?: number;
  created_at: string;
  current_progress?: number;
  current_metric?: number;
  metric_history?: MetricLog[];
}

export const api = {
  getHabits: async () => {
    const res = await axios.get<Habit[]>(`${API_URL}/habits/`);
    return res.data;
  },
  createHabit: async (data: { title: string; category: string; goal_id?: number }) => {
    const res = await axios.post<Habit>(`${API_URL}/habits/`, data);
    return res.data;
  },
  updateHabit: async (habitId: number, data: { title?: string; category?: string; status?: string; goal_id?: number }) => {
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
  createGoal: async (data: Partial<Goal>) => {
    const res = await axios.post<Goal>(`${API_URL}/goals/`, data);
    return res.data;
  },
  updateGoal: async (goalId: number, data: Partial<Goal>) => {
    const res = await axios.put<Goal>(`${API_URL}/goals/${goalId}`, data);
    return res.data;
  },
  deleteGoal: async (goalId: number) => {
    const res = await axios.delete(`${API_URL}/goals/${goalId}`);
    return res.data;
  },
  logMetric: async (goalId: number, date: string, value: number) => {
    const res = await axios.post<MetricLog>(`${API_URL}/goals/${goalId}/metric`, { date, value });
    return res.data;
  }
};
