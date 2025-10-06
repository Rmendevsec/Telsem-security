import React, { useState, useEffect } from 'react';
import './ProjectManagement.css';

const ProjectManagement = () => {
  const [activeView, setActiveView] = useState('projects');
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [ctfChallenges, setCtfChallenges] = useState([]);
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    target: '',
    type: 'web-app',
    priority: 'medium'
  });
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    projectId: '',
    assignee: '',
    dueDate: '',
    priority: 'medium'
  });
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // Mock data initialization
  useEffect(() => {
    const mockProjects = [
      {
        id: 1,
        name: 'E-commerce Platform Security Assessment',
        description: 'Comprehensive security testing for online store',
        target: 'https://store.example.com',
        type: 'web-app',
        status: 'in-progress',
        priority: 'high',
        progress: 65,
        startDate: '2024-01-10',
        endDate: '2024-01-25',
        tasks: 12,
        completedTasks: 8
      },
      {
        id: 2,
        name: 'Mobile Banking App Penetration Test',
        description: 'Security assessment for mobile banking application',
        target: 'https://api.bank.example.com',
        type: 'mobile-app',
        status: 'planned',
        priority: 'critical',
        progress: 0,
        startDate: '2024-01-20',
        endDate: '2024-02-05',
        tasks: 8,
        completedTasks: 0
      },
      {
        id: 3,
        name: 'Internal Network Security Audit',
        description: 'Internal network vulnerability assessment',
        target: '192.168.1.0/24',
        type: 'network',
        status: 'completed',
        priority: 'medium',
        progress: 100,
        startDate: '2024-01-05',
        endDate: '2024-01-15',
        tasks: 15,
        completedTasks: 15
      }
    ];

    const mockTasks = [
      {
        id: 1,
        title: 'SQL Injection Testing',
        description: 'Test all user input fields for SQL injection vulnerabilities',
        projectId: 1,
        assignee: 'John Doe',
        status: 'completed',
        priority: 'high',
        dueDate: '2024-01-15',
        estimatedHours: 4,
        actualHours: 3.5
      },
      {
        id: 2,
        title: 'XSS Vulnerability Assessment',
        description: 'Check for cross-site scripting vulnerabilities in forms',
        projectId: 1,
        assignee: 'Jane Smith',
        status: 'in-progress',
        priority: 'medium',
        dueDate: '2024-01-18',
        estimatedHours: 6,
        actualHours: 2
      },
      {
        id: 3,
        title: 'Authentication Bypass Testing',
        description: 'Test authentication mechanisms for bypass possibilities',
        projectId: 1,
        assignee: 'Mike Johnson',
        status: 'todo',
        priority: 'high',
        dueDate: '2024-01-20',
        estimatedHours: 8,
        actualHours: 0
      },
      {
        id: 4,
        title: 'API Endpoint Security',
        description: 'Security testing for all API endpoints',
        projectId: 2,
        assignee: 'Sarah Wilson',
        status: 'todo',
        priority: 'critical',
        dueDate: '2024-01-25',
        estimatedHours: 12,
        actualHours: 0
      }
    ];

    const mockCTFChallenges = [
      {
        id: 1,
        title: 'SQL Injection Challenge',
        description: 'Find and exploit SQL injection vulnerability',
        category: 'web',
        difficulty: 'easy',
        points: 100,
        status: 'solved',
        solvedBy: 45
      },
      {
        id: 2,
        title: 'Buffer Overflow',
        description: 'Exploit buffer overflow in custom application',
        category: 'binary',
        difficulty: 'hard',
        points: 500,
        status: 'unsolved',
        solvedBy: 12
      },
      {
        id: 3,
        title: 'Cryptography Challenge',
        description: 'Break weak encryption implementation',
        category: 'crypto',
        difficulty: 'medium',
        points: 250,
        status: 'in-progress',
        solvedBy: 28
      },
      {
        id: 4,
        title: 'Forensics Analysis',
        description: 'Analyze disk image for hidden data',
        category: 'forensics',
        difficulty: 'medium',
        points: 300,
        status: 'unsolved',
        solvedBy: 18
      }
    ];

    setProjects(mockProjects);
    setTasks(mockTasks);
    setCtfChallenges(mockCTFChallenges);
  }, []);

  const handleCreateProject = (e) => {
    e.preventDefault();
    const project = {
      id: projects.length + 1,
      ...newProject,
      status: 'planned',
      progress: 0,
      tasks: 0,
      completedTasks: 0,
      startDate: new Date().toISOString().split('T')[0]
    };
    setProjects([...projects, project]);
    setNewProject({ name: '', description: '', target: '', type: 'web-app', priority: 'medium' });
    setShowProjectModal(false);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    const task = {
      id: tasks.length + 1,
      ...newTask,
      status: 'todo',
      actualHours: 0
    };
    setTasks([...tasks, task]);
    setNewTask({ title: '', description: '', projectId: '', assignee: '', dueDate: '', priority: 'medium' });
    setShowTaskModal(false);
  };

  const updateTaskStatus = (taskId, newStatus) => {
    setTasks(tasks.map(task => 
      task.id === taskId ? { ...task, status: newStatus } : task
    ));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#00aa00';
      case 'in-progress': return '#ffaa00';
      case 'todo': return '#ff4444';
      case 'planned': return '#0088ff';
      default: return '#666666';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return '#ff0000';
      case 'high': return '#ff4444';
      case 'medium': return '#ffaa00';
      case 'low': return '#00aa00';
      default: return '#666666';
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return '#00aa00';
      case 'medium': return '#ffaa00';
      case 'hard': return '#ff4444';
      case 'expert': return '#ff0000';
      default: return '#666666';
    }
  };

  const calculateProjectProgress = (projectId) => {
    const projectTasks = tasks.filter(task => task.projectId === projectId);
    if (projectTasks.length === 0) return 0;
    
    const completedTasks = projectTasks.filter(task => task.status === 'completed').length;
    return Math.round((completedTasks / projectTasks.length) * 100);
  };

  return (
    <div className="project-management">
      <div className="pm-header">
        <h2>Project & Task Management</h2>
        <p>Organize and track your security testing projects and CTF challenges</p>
      </div>

      {/* Navigation Tabs */}
      <div className="pm-nav">
        <button 
          className={`pm-nav-btn ${activeView === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveView('projects')}
        >
          📁 Projects
        </button>
        <button 
          className={`pm-nav-btn ${activeView === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveView('tasks')}
        >
          ✅ Tasks
        </button>
        <button 
          className={`pm-nav-btn ${activeView === 'ctf' ? 'active' : ''}`}
          onClick={() => setActiveView('ctf')}
        >
          🏆 CTF Challenges
        </button>
        <button 
          className={`pm-nav-btn ${activeView === 'progress' ? 'active' : ''}`}
          onClick={() => setActiveView('progress')}
        >
          📊 Progress Tracking
        </button>
      </div>

      {/* Projects View */}
      {activeView === 'projects' && (
        <div className="projects-view">
          <div className="view-header">
            <h3>Security Projects</h3>
            <button 
              className="create-btn"
              onClick={() => setShowProjectModal(true)}
            >
              + New Project
            </button>
          </div>

          <div className="projects-grid">
            {projects.map(project => (
              <div key={project.id} className="project-card">
                <div className="project-header">
                  <h4>{project.name}</h4>
                  <div className="project-meta">
                    <span className={`priority-badge ${project.priority}`}>
                      {project.priority}
                    </span>
                    <span className={`status-badge ${project.status}`}>
                      {project.status}
                    </span>
                  </div>
                </div>
                
                <p className="project-description">{project.description}</p>
                
                <div className="project-details">
                  <div className="detail-item">
                    <span className="label">Target:</span>
                    <span className="value">{project.target}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Type:</span>
                    <span className="value">{project.type}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Timeline:</span>
                    <span className="value">{project.startDate} to {project.endDate}</span>
                  </div>
                </div>

                <div className="project-progress">
                  <div className="progress-header">
                    <span>Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${project.progress}%` }}
                    ></div>
                  </div>
                  <div className="progress-stats">
                    <span>{project.completedTasks}/{project.tasks} tasks completed</span>
                  </div>
                </div>

                <div className="project-actions">
                  <button className="action-btn view">View Details</button>
                  <button className="action-btn tasks">Manage Tasks</button>
                  <button className="action-btn report">Generate Report</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tasks View */}
      {activeView === 'tasks' && (
        <div className="tasks-view">
          <div className="view-header">
            <h3>Project Tasks</h3>
            <button 
              className="create-btn"
              onClick={() => setShowTaskModal(true)}
            >
              + New Task
            </button>
          </div>

          <div className="tasks-board">
            {/* Todo Column */}
            <div className="task-column">
              <h4 className="column-header todo">To Do ({tasks.filter(t => t.status === 'todo').length})</h4>
              {tasks.filter(task => task.status === 'todo').map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-header">
                    <h5>{task.title}</h5>
                    <span 
                      className="priority-dot"
                      style={{ backgroundColor: getPriorityColor(task.priority) }}
                    ></span>
                  </div>
                  <p className="task-description">{task.description}</p>
                  <div className="task-meta">
                    <span>Project: {projects.find(p => p.id === task.projectId)?.name}</span>
                    <span>Assignee: {task.assignee}</span>
                    <span>Due: {task.dueDate}</span>
                  </div>
                  <div className="task-actions">
                    <button 
                      className="status-btn"
                      onClick={() => updateTaskStatus(task.id, 'in-progress')}
                    >
                      Start
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* In Progress Column */}
            <div className="task-column">
              <h4 className="column-header in-progress">In Progress ({tasks.filter(t => t.status === 'in-progress').length})</h4>
              {tasks.filter(task => task.status === 'in-progress').map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-header">
                    <h5>{task.title}</h5>
                    <span 
                      className="priority-dot"
                      style={{ backgroundColor: getPriorityColor(task.priority) }}
                    ></span>
                  </div>
                  <p className="task-description">{task.description}</p>
                  <div className="task-meta">
                    <span>Hours: {task.actualHours}/{task.estimatedHours}</span>
                    <span>Due: {task.dueDate}</span>
                  </div>
                  <div className="task-actions">
                    <button 
                      className="status-btn"
                      onClick={() => updateTaskStatus(task.id, 'completed')}
                    >
                      Complete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Completed Column */}
            <div className="task-column">
              <h4 className="column-header completed">Completed ({tasks.filter(t => t.status === 'completed').length})</h4>
              {tasks.filter(task => task.status === 'completed').map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-header">
                    <h5>{task.title}</h5>
                    <span className="completed-badge">✅</span>
                  </div>
                  <p className="task-description">{task.description}</p>
                  <div className="task-meta">
                    <span>Completed: {task.dueDate}</span>
                    <span>Hours: {task.actualHours}</span>
                  </div>
                  <div className="task-actions">
                    <button className="action-btn view">View Report</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CTF Challenges View */}
      {activeView === 'ctf' && (
        <div className="ctf-view">
          <div className="view-header">
            <h3>CTF Challenges</h3>
            <div className="ctf-stats">
              <span>Total Points: 1150</span>
              <span>Solved: 2/4</span>
            </div>
          </div>

          <div className="challenges-grid">
            {ctfChallenges.map(challenge => (
              <div key={challenge.id} className="challenge-card">
                <div className="challenge-header">
                  <h4>{challenge.title}</h4>
                  <div className="challenge-meta">
                    <span 
                      className="difficulty-badge"
                      style={{ backgroundColor: getDifficultyColor(challenge.difficulty) }}
                    >
                      {challenge.difficulty}
                    </span>
                    <span className="points-badge">{challenge.points} pts</span>
                  </div>
                </div>
                
                <p className="challenge-description">{challenge.description}</p>
                
                <div className="challenge-info">
                  <span className="category">Category: {challenge.category}</span>
                  <span className="solved-by">Solved by: {challenge.solvedBy} users</span>
                </div>

                <div className="challenge-status">
                  <span className={`status ${challenge.status}`}>
                    {challenge.status === 'solved' ? '✅ Solved' : 
                     challenge.status === 'in-progress' ? '🔄 In Progress' : '❌ Unsolved'}
                  </span>
                </div>

                <div className="challenge-actions">
                  {challenge.status === 'solved' ? (
                    <button className="action-btn view">View Solution</button>
                  ) : (
                    <button className="action-btn start">Start Challenge</button>
                  )}
                  <button className="action-btn hint">Get Hint</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progress Tracking View */}
      {activeView === 'progress' && (
        <div className="progress-view">
          <div className="view-header">
            <h3>Progress Tracking</h3>
            <button className="export-btn">Export Progress Report</button>
          </div>

          <div className="progress-stats">
            <div className="stat-card">
              <h4>Overall Progress</h4>
              <div className="progress-circle">
                <div className="circle-value">65%</div>
              </div>
              <div className="stat-details">
                <span>3 Projects</span>
                <span>12 Tasks</span>
                <span>8 Completed</span>
              </div>
            </div>

            <div className="stat-card">
              <h4>Task Distribution</h4>
              <div className="distribution-chart">
                <div className="chart-item">
                  <span>To Do</span>
                  <div className="chart-bar">
                    <div className="bar-fill todo" style={{ width: '25%' }}></div>
                  </div>
                  <span>25%</span>
                </div>
                <div className="chart-item">
                  <span>In Progress</span>
                  <div className="chart-bar">
                    <div className="bar-fill in-progress" style={{ width: '25%' }}></div>
                  </div>
                  <span>25%</span>
                </div>
                <div className="chart-item">
                  <span>Completed</span>
                  <div className="chart-bar">
                    <div className="bar-fill completed" style={{ width: '50%' }}></div>
                  </div>
                  <span>50%</span>
                </div>
              </div>
            </div>

            <div className="stat-card">
              <h4>Upcoming Deadlines</h4>
              <div className="deadlines-list">
                {tasks.filter(task => task.status !== 'completed').slice(0, 3).map(task => (
                  <div key={task.id} className="deadline-item">
                    <span className="task-title">{task.title}</span>
                    <span className="due-date">{task.dueDate}</span>
                    <span 
                      className="priority-indicator"
                      style={{ backgroundColor: getPriorityColor(task.priority) }}
                    ></span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="progress-timeline">
            <h4>Recent Activity</h4>
            <div className="timeline">
              <div className="timeline-item">
                <div className="timeline-marker"></div>
                <div className="timeline-content">
                  <strong>SQL Injection Testing</strong> completed
                  <span className="timeline-date">2 hours ago</span>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-marker"></div>
                <div className="timeline-content">
                  <strong>XSS Assessment</strong> started
                  <span className="timeline-date">4 hours ago</span>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-marker"></div>
                <div className="timeline-content">
                  New project <strong>Mobile Banking App</strong> created
                  <span className="timeline-date">1 day ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Project Creation Modal */}
      {showProjectModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Create New Project</h3>
              <button onClick={() => setShowProjectModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="form-group">
                <label>Project Name</label>
                <input
                  type="text"
                  value={newProject.name}
                  onChange={(e) => setNewProject({...newProject, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject({...newProject, description: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Target</label>
                  <input
                    type="text"
                    value={newProject.target}
                    onChange={(e) => setNewProject({...newProject, target: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select
                    value={newProject.type}
                    onChange={(e) => setNewProject({...newProject, type: e.target.value})}
                  >
                    <option value="web-app">Web Application</option>
                    <option value="mobile-app">Mobile Application</option>
                    <option value="network">Network</option>
                    <option value="api">API</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={newProject.priority}
                  onChange={(e) => setNewProject({...newProject, priority: e.target.value})}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowProjectModal(false)}>Cancel</button>
                <button type="submit">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Creation Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Create New Task</h3>
              <button onClick={() => setShowTaskModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label>Task Title</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Project</label>
                  <select
                    value={newTask.projectId}
                    onChange={(e) => setNewTask({...newTask, projectId: e.target.value})}
                    required
                  >
                    <option value="">Select Project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assignee</label>
                  <input
                    type="text"
                    value={newTask.assignee}
                    onChange={(e) => setNewTask({...newTask, assignee: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({...newTask, dueDate: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({...newTask, priority: e.target.value})}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit">Create Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectManagement;