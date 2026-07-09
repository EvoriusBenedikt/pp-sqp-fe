import { useState, useEffect } from 'react';
import { Flame, Plus, Check, Target, Edit2, Trash2, X, Activity } from 'lucide-react';
import { api } from './api';
import type { Habit, Goal } from './api';
import { format, differenceInDays } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot, ReferenceLine } from 'recharts';

function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Add Habit State
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('daily');
  const [newHabitGoalId, setNewHabitGoalId] = useState<number | ''>('');

  // Edit Habit State
  const [editingHabitId, setEditingHabitId] = useState<number | null>(null);
  const [editingHabitTitle, setEditingHabitTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Add Goal State
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalType, setNewGoalType] = useState('habit'); // 'habit' | 'metric'
  const [newGoalTargetDate, setNewGoalTargetDate] = useState('');
  const [newGoalTargetCount, setNewGoalTargetCount] = useState(100);
  const [newGoalStartValue, setNewGoalStartValue] = useState(0);
  const [newGoalTargetValue, setNewGoalTargetValue] = useState(0);
  const [newGoalUnit, setNewGoalUnit] = useState('');
  const [goalFormError, setGoalFormError] = useState('');

  // Edit Goal State
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [editingGoalTitle, setEditingGoalTitle] = useState('');
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<number | null>(null);

  // Metric Logging State
  const [loggingMetricGoalId, setLoggingMetricGoalId] = useState<number | null>(null);
  const [metricLogValue, setMetricLogValue] = useState<number | ''>('');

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
        goal_id: newHabitCategory === 'goal' && newHabitGoalId !== '' ? Number(newHabitGoalId) : undefined,
      });
      setNewHabitTitle('');
      setShowAddHabit(false);
      fetchData();
    } catch (error) {
      console.error('Error creating habit:', error);
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoalFormError('');

    if (!newGoalTitle.trim()) {
      setGoalFormError('Please enter a goal title.');
      return;
    }
    if (!newGoalTargetDate) {
      setGoalFormError('Please select a target date.');
      return;
    }

    if (newGoalType === 'metric') {
      if (!newGoalUnit.trim()) {
        setGoalFormError('Please enter a unit for your metric.');
        return;
      }
      if (newGoalStartValue === newGoalTargetValue) {
        setGoalFormError('Target value must be different from start value.');
        return;
      }
    }

    try {
      await api.createGoal({
        title: newGoalTitle,
        goal_type: newGoalType,
        target_date: newGoalTargetDate || undefined,
        target_count: newGoalType === 'habit' ? newGoalTargetCount : undefined,
        start_value: newGoalType === 'metric' ? newGoalStartValue : undefined,
        target_value: newGoalType === 'metric' ? newGoalTargetValue : undefined,
        unit: newGoalType === 'metric' ? newGoalUnit : undefined,
      });
      setNewGoalTitle('');
      setShowAddGoal(false);
      fetchData();
    } catch (error) {
      console.error('Error creating goal:', error);
    }
  };

  const handleUpdateGoal = async (e: React.FormEvent, id: number) => {
    e.preventDefault();
    if (!editingGoalTitle.trim()) {
      setEditingGoalId(null);
      return;
    }

    try {
      await api.updateGoal(id, { title: editingGoalTitle });
      setEditingGoalId(null);
      fetchData();
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const handleDeleteGoal = async (id: number) => {
    try {
      await api.deleteGoal(id);
      setConfirmDeleteGoalId(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting goal:', error);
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
    const doneToday = habit.logs.some(log => log.date === todayStr && log.done);
    
    setHabits(habits.map(h => {
      if (h.id === habit.id) {
        let newStreak = h.streak;
        if (!doneToday) newStreak++;
        else newStreak--; 
        return { ...h, streak: Math.max(0, newStreak) }; 
      }
      return h;
    }));

    try {
      await api.logHabit(habit.id, todayStr, !doneToday);
      fetchData(); 
    } catch (error) {
      console.error('Error logging habit:', error);
      fetchData(); 
    }
  };

  const handleLogMetric = async (e: React.FormEvent, goalId: number) => {
    e.preventDefault();
    if (metricLogValue === '') return;

    try {
      await api.logMetric(goalId, todayStr, Number(metricLogValue));
      setLoggingMetricGoalId(null);
      setMetricLogValue('');
      fetchData();
    } catch (error) {
      console.error('Error logging metric:', error);
    }
  };

  const isHabitDoneToday = (habit: Habit) => {
    return habit.logs.some(log => log.date === todayStr && log.done);
  };

  const renderHabitList = (categoryHabits: Habit[], emptyMessage: string) => {
    if (categoryHabits.length === 0) {
      return <div className="text-muted text-sm italic py-2">{emptyMessage}</div>;
    }
    return categoryHabits.map(habit => {
      const done = isHabitDoneToday(habit);
      const isEditing = editingHabitId === habit.id;
      const linkedGoal = goals.find(g => g.id === habit.goal_id);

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
                  {linkedGoal && (
                    <div className="text-xs text-muted mt-1 flex items-center gap-1">
                      <Target size={12} /> {linkedGoal.title}
                    </div>
                  )}
                  <div className="text-xs text-muted mt-1" style={{ opacity: 0.6 }}>Added {format(new Date(habit.created_at), 'MMM do, yyyy')}</div>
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
    });
  };

  const renderGoalHeader = (goal: Goal, typeLabel: string, Icon: any, daysLeftText: string) => (
    <div className="flex justify-between items-start mb-2">
      <div>
        {editingGoalId === goal.id ? (
          <form className="flex gap-2 mb-1" onSubmit={(e) => handleUpdateGoal(e, goal.id)}>
            <input 
              type="text"
              className="input"
              value={editingGoalTitle}
              onChange={e => setEditingGoalTitle(e.target.value)}
              autoFocus
              style={{ padding: '0.25rem 0.5rem', minWidth: '150px' }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.25rem 0.5rem' }}>Save</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditingGoalId(null)} style={{ padding: '0.25rem 0.5rem' }}><X size={16}/></button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-lg">{goal.title}</h3>
            <div className="flex gap-1">
              <button 
                className="btn-ghost" 
                style={{ padding: '0.25rem', border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.5 }}
                onClick={() => { setEditingGoalId(goal.id); setEditingGoalTitle(goal.title); setConfirmDeleteGoalId(null); }}
              ><Edit2 size={14}/></button>
              {confirmDeleteGoalId === goal.id ? (
                <button 
                  className="btn-primary text-xs" 
                  style={{ padding: '0.25rem 0.5rem', background: '#ef4444', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  onClick={() => handleDeleteGoal(goal.id)}
                >Sure?</button>
              ) : (
                <button 
                  className="btn-ghost" 
                  style={{ padding: '0.25rem', border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.5, color: '#ef4444' }}
                  onClick={() => setConfirmDeleteGoalId(goal.id)}
                ><Trash2 size={14}/></button>
              )}
            </div>
          </div>
        )}
        <p className="text-xs text-muted flex items-center gap-1">
          <Icon size={12}/> {typeLabel} • Added {format(new Date(goal.created_at), 'MMM do, yyyy')}
        </p>
      </div>
      {daysLeftText && <span className="badge badge-goal">{daysLeftText}</span>}
    </div>
  );

  const renderGoalCard = (goal: Goal) => {
    let daysLeftText = '';
    if (goal.target_date) {
      const days = differenceInDays(new Date(goal.target_date), new Date());
      daysLeftText = days > 0 ? `${days} days left` : days === 0 ? 'Due today' : `${Math.abs(days)} days overdue`;
    }

    if (goal.goal_type === 'habit') {
      const progress = goal.current_progress || 0;
      const target = goal.target_count || 1;
      const percent = Math.min(100, Math.round((progress / target) * 100));
      
      return (
        <div key={goal.id} className="card mb-4">
          {renderGoalHeader(goal, 'Habit Driven', Activity, daysLeftText)}
          
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Progress</span>
              <span>{progress} / {target} ({percent}%)</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${percent}%`, height: '100%', background: 'var(--primary-color)', transition: 'width 0.3s ease' }}></div>
            </div>
          </div>
        </div>
      );
    } else {
      // Metric Goal
      const current = goal.current_metric ?? goal.start_value ?? 0;
      const target = goal.target_value ?? 0;
      const start = goal.start_value ?? 0;
      const unit = goal.unit || '';
      
      let percent = 0;
      if (target !== start) {
        // Handle both increasing (0 to 100) and decreasing (100 to 75) metrics
        const totalDiff = Math.abs(target - start);
        const currentDiff = Math.abs(current - start);
        percent = Math.min(100, Math.max(0, Math.round((currentDiff / totalDiff) * 100)));
      }

      // Prepare chart data
      const data = (goal.metric_history || []).map(m => ({ date: m.date, value: m.value }));
      // Ensure the chart has the start value if no logs exist yet
      if (data.length === 0 && goal.start_value !== undefined) {
        data.push({ date: format(new Date(goal.created_at), 'yyyy-MM-dd'), value: goal.start_value });
      }
      
      // We want to force the X-axis to include the target date if it exists, so the dot renders
      if (goal.target_date && !data.some(d => d.date === goal.target_date)) {
        data.push({ date: goal.target_date, value: null as any }); // Push null value just to extend the X-axis domain
      }

      return (
        <div key={goal.id} className="card mb-4">
          {renderGoalHeader(goal, 'Metric Driven', Target, daysLeftText)}
          
          <div className="flex items-end justify-between mt-4 mb-4">
            <div>
              <div className="text-2xl font-bold text-primary">{current} {unit}</div>
              <div className="text-xs text-muted">Current</div>
            </div>
            <div className="text-right">
              <div className="text-xl font-bold">{target} {unit}</div>
              <div className="text-xs text-muted">Target Goal</div>
            </div>
          </div>

          {/* Line Chart */}
          <div style={{ width: '100%', height: 150, marginTop: '1rem', marginBottom: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="date" tick={{fontSize: 10, fill: 'var(--text-muted)'}} />
                <YAxis domain={['auto', 'auto']} tick={{fontSize: 10, fill: 'var(--text-muted)'}} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                <ReferenceLine y={target} stroke="#ef4444" strokeDasharray="3 3" />
                {goal.target_date && (
                   <ReferenceDot x={goal.target_date} y={target} r={4} fill="#ef4444" stroke="none" />
                )}
                <Line type="monotone" dataKey="value" stroke="var(--primary-color)" strokeWidth={3} dot={{ r: 4, fill: 'var(--primary-color)', strokeWidth: 0 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            {loggingMetricGoalId === goal.id ? (
              <form className="flex gap-2" onSubmit={(e) => handleLogMetric(e, goal.id)}>
                <input 
                  type="number"
                  step="any"
                  placeholder={`Current ${unit}`}
                  className="input flex-1"
                  value={metricLogValue}
                  onChange={e => setMetricLogValue(e.target.value ? Number(e.target.value) : '')}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-ghost" onClick={() => setLoggingMetricGoalId(null)}>Cancel</button>
              </form>
            ) : (
              <button 
                className="btn btn-ghost w-full text-sm flex justify-center items-center gap-2"
                onClick={() => setLoggingMetricGoalId(goal.id)}
              >
                <Edit2 size={14} /> Update Current Metric
              </button>
            )}
          </div>
        </div>
      );
    }
  };

  const dailyHabits = habits.filter(h => h.category === 'daily');
  const buildingHabits = habits.filter(h => h.category === 'building');
  const goalHabits = habits.filter(h => h.category === 'goal');

  return (
    <div className="animate-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-xl">Side Quest</h1>
          <p className="text-muted text-sm">{format(new Date(), 'EEEE, MMMM do')}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={() => { setShowAddGoal(!showAddGoal); setShowAddHabit(false); setGoalFormError(''); }}>
            <Target size={18} /> Add Goal
          </button>
          <button className="btn btn-primary" onClick={() => { setShowAddHabit(!showAddHabit); setShowAddGoal(false); }}>
            <Plus size={18} /> Add Quest
          </button>
        </div>
      </header>

      {/* ADD GOAL FORM */}
      {showAddGoal && (
        <div className="card mb-6 animate-in border-primary">
          <h2 className="mb-4 text-lg text-primary flex items-center gap-2"><Target size={18}/> New Long-Term Goal</h2>
          
          {goalFormError && (
            <div className="text-sm font-bold mb-4" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              {goalFormError}
            </div>
          )}

          <form onSubmit={handleAddGoal} className="flex flex-col gap-4">
            <input
              type="text"
              placeholder="What is your big goal? (e.g. Run a marathon, Lose 10kg)"
              className="input w-full"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              autoFocus
            />
            
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-xs text-muted mb-1 block">Goal Type</label>
                <select className="input w-full" value={newGoalType} onChange={(e) => setNewGoalType(e.target.value)}>
                  <option value="habit">Habit Driven (Consistency)</option>
                  <option value="metric">Metric Driven (Value over time)</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-xs text-muted mb-1 block">Target Date</label>
                <input type="date" className="input w-full" value={newGoalTargetDate} onChange={e => setNewGoalTargetDate(e.target.value)} />
              </div>
            </div>

            {newGoalType === 'habit' && (
              <div>
                <label className="text-xs text-muted mb-1 block">Target Completions (Milestone)</label>
                <input type="number" className="input w-full" value={newGoalTargetCount} onChange={e => setNewGoalTargetCount(Number(e.target.value))} min={1} />
                <p className="text-xs text-muted mt-1">Checking off a linked 'Goal Related' habit will add 1 to your progress.</p>
              </div>
            )}

            {newGoalType === 'metric' && (
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs text-muted mb-1 block">Start Value</label>
                  <input type="number" step="any" className="input w-full" value={newGoalStartValue} onChange={e => setNewGoalStartValue(Number(e.target.value))} />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-muted mb-1 block">Target Value</label>
                  <input type="number" step="any" className="input w-full" value={newGoalTargetValue} onChange={e => setNewGoalTargetValue(Number(e.target.value))} />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-muted mb-1 block">Unit (e.g. kg, $)</label>
                  <input type="text" className="input w-full" value={newGoalUnit} onChange={e => setNewGoalUnit(e.target.value)} />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 mt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setShowAddGoal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Create Goal</button>
            </div>
          </form>
        </div>
      )}

      {/* ADD HABIT FORM */}
      {showAddHabit && (
        <div className="card mb-6 animate-in border-primary">
          <h2 className="mb-4 text-lg text-primary flex items-center gap-2"><Plus size={18}/> New Habit</h2>
          <form onSubmit={handleAddHabit} className="flex gap-4 flex-wrap">
            <input
              type="text"
              placeholder="What habit do you want to build?"
              className="input flex-1 min-w-[200px]"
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
            
            {newHabitCategory === 'goal' && goals.length > 0 && (
              <select 
                className="input" 
                style={{ width: 'auto' }}
                value={newHabitGoalId}
                onChange={(e) => setNewHabitGoalId(e.target.value)}
              >
                <option value="">-- Link to Goal --</option>
                {goals.map(g => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            )}

            <button type="submit" className="btn btn-primary">Save</button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center text-muted mt-8">Loading your quests...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* LEFT COLUMN: HABITS */}
          <div className="flex flex-col gap-6">
            <div className="card">
              <h2 className="mb-4 text-xl">Daily Habits</h2>
              {renderHabitList(dailyHabits, "No daily habits added yet.")}
            </div>

            <div className="card">
              <h2 className="mb-4 text-xl">Building</h2>
              {renderHabitList(buildingHabits, "No habits currently being built.")}
            </div>

            <div className="card">
              <h2 className="mb-4 text-xl">Goal Related</h2>
              {renderHabitList(goalHabits, "No goal-related habits added yet.")}
            </div>
          </div>

          {/* RIGHT COLUMN: GOALS */}
          <div className="flex flex-col gap-4">
            <h2 className="text-xl flex items-center gap-2 mb-2"><Target size={20} /> Long-Term Goals</h2>
            {goals.length === 0 ? (
              <div className="card text-center text-muted italic py-8">
                No long-term goals set. Click "Add Goal" to get started!
              </div>
            ) : (
              goals.map(goal => renderGoalCard(goal))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
