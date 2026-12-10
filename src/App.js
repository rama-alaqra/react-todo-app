import React, { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const STORAGE_KEY = 'todo-app.tasks';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
];

// Read saved tasks; storage can be unavailable (private mode), so fail quietly.
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Saving is a convenience; the app still works without it.
    }
  }, [tasks]);

  const counts = useMemo(() => {
    const done = tasks.filter((t) => t.done).length;
    return { all: tasks.length, active: tasks.length - done, done };
  }, [tasks]);

  const visible = tasks.filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.done : !t.done
  );

  function resetForm() {
    setTitle('');
    setDescription('');
    setEditingId(null);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      titleRef.current.focus();
      return;
    }
    const cleanDescription = description.trim();
    if (editingId) {
      setTasks((list) =>
        list.map((t) =>
          t.id === editingId ? { ...t, title: cleanTitle, description: cleanDescription } : t
        )
      );
    } else {
      setTasks((list) => [
        { id: newId(), title: cleanTitle, description: cleanDescription, done: false },
        ...list,
      ]);
      if (filter === 'done') setFilter('all');
    }
    resetForm();
    titleRef.current.focus();
  }

  function startEdit(task) {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description);
    titleRef.current.focus();
  }

  function toggleDone(id) {
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function remove(id) {
    setTasks((list) => list.filter((t) => t.id !== id));
    if (editingId === id) resetForm();
  }

  function clearDone() {
    setTasks((list) => list.filter((t) => !t.done));
  }

  function clearAll() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setTasks([]);
    resetForm();
    setConfirmClear(false);
  }

  const emptyMessage =
    tasks.length === 0
      ? 'No tasks yet. Add your first one above.'
      : filter === 'done'
        ? 'Nothing finished yet. Tick a task when it’s done.'
        : 'All caught up. Every task is done.';

  return (
    <div className="page">
      <main className="card">
        <header className="card-head">
          <h1>To-do list</h1>
          <p className="summary">
            {counts.all === 0
              ? 'Plan your day, one task at a time.'
              : `${counts.active} to do, ${counts.done} done`}
          </p>
          {counts.all > 0 && (
            <div
              className="progress"
              role="progressbar"
              aria-label="Tasks completed"
              aria-valuemin={0}
              aria-valuemax={counts.all}
              aria-valuenow={counts.done}
            >
              <span style={{ width: `${(counts.done / counts.all) * 100}%` }} />
            </div>
          )}
        </header>

        <form className={`task-form${editingId ? ' is-editing' : ''}`} onSubmit={handleSubmit}>
          <label className="field">
            <span>{editingId ? 'Edit task' : 'New task'}</span>
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs doing?"
              maxLength={120}
              required
            />
          </label>
          <label className="field">
            <span>Details <em>(optional)</em></span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a note, a link or a deadline"
              rows={2}
              maxLength={500}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingId ? 'Save changes' : 'Add task'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <nav className="filters" aria-label="Filter tasks">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter${filter === f.id ? ' is-active' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label} <span className="count">{counts[f.id]}</span>
            </button>
          ))}
        </nav>

        {visible.length === 0 ? (
          <p className="empty">{emptyMessage}</p>
        ) : (
          <ul className="tasks">
            {visible.map((task) => (
              <li
                key={task.id}
                className={`task${task.done ? ' is-done' : ''}${editingId === task.id ? ' is-editing' : ''}`}
              >
                <label className="check">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleDone(task.id)}
                    aria-label={`Mark "${task.title}" as ${task.done ? 'not done' : 'done'}`}
                  />
                  <span className="box" aria-hidden="true" />
                </label>
                <div className="task-text">
                  <p className="task-title">{task.title}</p>
                  {task.description && <p className="task-desc">{task.description}</p>}
                </div>
                <div className="task-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => startEdit(task)}
                    aria-label={`Edit "${task.title}"`}
                    title="Edit"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => remove(task.id)}
                    aria-label={`Delete "${task.title}"`}
                    title="Delete"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {tasks.length > 0 && (
          <footer className="card-foot">
            <button
              type="button"
              className="link-btn"
              onClick={clearDone}
              disabled={counts.done === 0}
            >
              Clear done
            </button>
            <span className="foot-right">
              {confirmClear && <span className="confirm-text">Delete every task?</span>}
              <button
                type="button"
                className={`link-btn${confirmClear ? ' danger' : ''}`}
                onClick={clearAll}
                onBlur={() => setConfirmClear(false)}
              >
                {confirmClear ? 'Yes, clear all' : 'Clear all'}
              </button>
            </span>
          </footer>
        )}
      </main>
      <p className="credit">
        Built with React by{' '}
        <a href="https://rama-alaqra.github.io" target="_blank" rel="noopener noreferrer">
          Rama Alaqra
        </a>
      </p>
    </div>
  );
}

export default App;
