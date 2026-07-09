import { useState, useEffect } from 'react';
import { Flame, Plus, Check, Target, Edit2, Trash2, X } from 'lucide-react';
import { api } from './api';
import type { Habit, Goal } from './api';
import { format } from 'date-fns';

function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('daily');

  const [editingHabitId, setEditingHabitId] = useState<number | null>(null);
  const [editingHabitTitle, setEditingHabitTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [habitsData, goalsData] = await Promise.all([
        api.getHabits(),
        api.getGoals()
      ]);
      setHabits(habitsData);
      setGoals(goalsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    try {
      await api.createHabit({
        title: newHabitTitle,
        category: newHabitCategory,
      });
      setNewHabitTitle('');
      setShowAddHabit(false);
      fetchData();
    } catch (error) {
      console.error('Error creating habit:', error);
    }
  };

  const handleUpdateHabit = async (e: React.FormEvent, id: number) => {
    e.preventDefault();
    if (!editingHabitTitle.trim()) {
      setEditingHabitId(null);
      return;
    }

    try {
      await api.updateHabit(id, { title: editingHabitTitle });
      setEditingHabitId(null);
      fetchData();
    } catch (error) {
      console.error('Error updating habit:', error);
    }
  };

  const handleDeleteHabit = async (id: number) => {
    try {
      await api.deleteHabit(id);
      setConfirmDeleteId(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting habit:', error);
    }
  };

  const handleToggleHabit = async (habit: Habit) => {
    // Check if it's already done today
    const doneToday = habit.logs.some(log => log.date === todayStr && log.done);
    
    // Optimistic UI update
    setHabits(habits.map(h => {
      if (h.id === habit.id) {
        let newStreak = h.streak;
        if (!doneToday) newStreak++;
        else newStreak--; // If we are unchecking, theoretically streak goes down, but simplistic here.
        return { ...h, streak: Math.max(0, newStreak) }; 
      }
      return h;
    }));

    try {
      await api.logHabit(habit.id, todayStr, !doneToday);
      fetchData(); // Refresh to get accurate server state
    } catch (error) {
      console.error('Error logging habit:', error);
      fetchData(); // Revert on error
    }
  };

  const isHabitDoneToday = (habit: Habit) => {
    return habit.logs.some(log => log.date === todayStr && log.done);
  };

  return (
    <div className="animate-in">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-xl">Side Quest</h1>
          <p className="text-muted text-sm">{format(new Date(), 'EEEE, MMMM do')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddHabit(!showAddHabit)}>
          <Plus size={18} /> Add Quest
        </button>
      </header>

      {showAddHabit && (
        <div className="card mb-6 animate-in">
          <h2 className="mb-4">New Habit</h2>
          <form onSubmit={handleAddHabit} className="flex gap-4">
            <input
              type="text"
              placeholder="What habit do you want to build?"
              className="input flex-1"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
              autoFocus
            />
            <select 
              className="input" 
              style={{ width: 'auto' }}
              value={newHabitCategory}
              onChange={(e) => setNewHabitCategory(e.target.value)}
            >
              <option value="daily">Daily Habit</option>
              <option value="building">Building</option>
              <option value="goal">Goal Related</option>
            </select>
            <button type="submit" className="btn btn-primary">Save</button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center text-muted mt-8">Loading your quests...</div>
      ) : (
        <div className="mb-8">
          <h2 className="mb-4">Today's Quests</h2>
          {habits.length === 0 ? (
            <div className="text-center text-muted card">
              No active habits. Add one to start your journey!
            </div>
          ) : (
            habits.map(habit => {
              const done = isHabitDoneToday(habit);
              const isEditing = editingHabitId === habit.id;

              return (
                <div key={habit.id} className={`habit-item ${done ? 'done' : ''}`}>
                  <div className="flex items-center gap-4 flex-1">
                    <div 
                      className={`checkbox-toggle ${done ? 'active' : ''}`}
                      onClick={() => handleToggleHabit(habit)}
                    >
                      <Check className="checkbox-icon" size={20} />
                    </div>
                    <div className="flex-1">
                      {isEditing ? (
                        <form 
                          className="flex gap-2 w-full" 
                          onSubmit={(e) => handleUpdateHabit(e, habit.id)}
                        >
                          <input 
                            type="text"
                            className="input"
                            value={editingHabitTitle}
                            onChange={e => setEditingHabitTitle(e.target.value)}
                            autoFocus
                            style={{ padding: '0.25rem 0.5rem' }}
                          />
                          <button type="submit" className="btn btn-primary" style={{ padding: '0.25rem 0.5rem' }}>
                            Save
                          </button>
                          <button type="button" className="btn btn-ghost" onClick={() => setEditingHabitId(null)} style={{ padding: '0.25rem 0.5rem' }}>
                            <X size={16} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="font-bold">{habit.title}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`badge badge-${habit.category}`}>
                              {habit.category}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {habit.streak > 0 && !isEditing && (
                      <div className="streak-flame" title={`${habit.streak} day streak!`}>
                        <Flame size={20} />
                        <span>{habit.streak}</span>
                      </div>
                    )}
                    
                    {!isEditing && (
                      <div className="flex gap-2 text-muted" style={{ opacity: 0.5 }}>
                        <button 
                          className="btn-ghost" 
                          style={{ padding: '0.25rem', border: 'none', background: 'transparent', cursor: 'pointer' }}
                          onClick={() => {
                            setEditingHabitId(habit.id);
                            setEditingHabitTitle(habit.title);
                            setConfirmDeleteId(null);
                          }}
                        >
                          <Edit2 size={16} />
                        </button>
                        {confirmDeleteId === habit.id ? (
                          <button 
                            className="btn-primary text-sm"
                            style={{ padding: '0.25rem 0.5rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleDeleteHabit(habit.id)}
                          >
                            Sure?
                          </button>
                        ) : (
                          <button 
                            className="btn-ghost"
                            style={{ padding: '0.25rem', border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444' }}
                            onClick={() => setConfirmDeleteId(habit.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="mt-8">
        <h2 className="mb-4 flex items-center gap-2"><Target size={20} /> Long-Term Goals</h2>
        <div className="card text-center text-muted">
          Goals view coming soon... ({goals.length} goals loaded)
        </div>
      </div>
    </div>
  );
}

export default App;
