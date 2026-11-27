// backend/src/controllers/dashboardController.js
const Project = require('../models/Project');
const Task = require('../models/Task');
const WorkspaceMember = require('../models/WorkspaceMember');
const ActivityLog = require('../models/ActivityLog');
const { successResponse } = require('../utils/responseHandler');

// @desc    Get dashboard overview data (Role-aware)
// @route   GET /api/v1/dashboard/overview
// @access  Private
const getDashboardOverview = async (req, res, next) => {
  try {
    const workspaceId = req.workspace._id;
    const isOwner = req.memberRole === 'Owner';
    const isManager = req.memberRole === 'Manager';

    // Base filters
    let projectFilter = { workspace: workspaceId, isArchived: false };
    let taskFilter = { workspace: workspaceId, isArchived: false };
    let activityFilter = { workspace: workspaceId };

    if (isOwner) {
      // Owner has full visibility across the entire workspace
    } else if (isManager) {
      // Manager analytics: Scoped to assigned / managed projects
      const managedProjects = await Project.find({
        workspace: workspaceId,
        $or: [{ manager: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const pIds = managedProjects.map((p) => p._id);

      projectFilter._id = { $in: pIds };
      taskFilter.project = { $in: pIds };
      activityFilter.project = { $in: pIds };
    } else {
      // Team Member analytics: Scoped to personal tasks and member projects
      taskFilter.assignedTo = req.user._id;

      const memberProjects = await Project.find({
        workspace: workspaceId,
        members: req.user._id,
      }).select('_id');
      const memberPIds = memberProjects.map((p) => p._id);
      projectFilter._id = { $in: memberPIds };

      // Relevant activities for Member (own actions, assigned tasks, or member projects)
      const assignedTasks = await Task.find({
        workspace: workspaceId,
        assignedTo: req.user._id,
      }).select('_id');
      const assignedTaskIds = assignedTasks.map((t) => t._id);

      activityFilter.$or = [
        { actor: req.user._id },
        { task: { $in: assignedTaskIds } },
        { project: { $in: memberPIds } },
      ];
    }

    // Projects stats
    const totalProjects = await Project.countDocuments(projectFilter);
    const activeProjects = await Project.countDocuments({
      ...projectFilter,
      status: { $in: ['Planning', 'In Progress'] },
    });
    const completedProjects = await Project.countDocuments({
      ...projectFilter,
      status: 'Completed',
    });

    // Tasks stats
    const totalTasks = await Task.countDocuments(taskFilter);
    const completedTasks = await Task.countDocuments({
      ...taskFilter,
      status: 'Completed',
    });
    const inProgressTasks = await Task.countDocuments({
      ...taskFilter,
      status: 'In Progress',
    });
    const inReviewTasks = await Task.countDocuments({
      ...taskFilter,
      status: 'In Review',
    });
    const pendingTasks = await Task.countDocuments({
      ...taskFilter,
      status: { $ne: 'Completed' },
    });

    // BR-006: Completed tasks must not be counted as overdue
    const now = new Date();
    const overdueTasks = await Task.countDocuments({
      ...taskFilter,
      status: { $ne: 'Completed' },
      dueDate: { $lt: now },
    });

    // Tasks completed in the last 7 days
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const completedThisWeek = await Task.countDocuments({
      ...taskFilter,
      status: 'Completed',
      updatedAt: { $gte: oneWeekAgo },
    });

    // Tasks by Status
    const statusCounts = [
      { name: 'To Do', value: await Task.countDocuments({ ...taskFilter, status: 'To Do' }), color: '#94A3B8' },
      { name: 'In Progress', value: inProgressTasks, color: '#3B82F6' },
      { name: 'In Review', value: inReviewTasks, color: '#F59E0B' },
      { name: 'Completed', value: completedTasks, color: '#10B981' },
    ];

    // Tasks by Priority
    const priorityCounts = [
      { name: 'Low', count: await Task.countDocuments({ ...taskFilter, priority: 'Low' }) },
      { name: 'Medium', count: await Task.countDocuments({ ...taskFilter, priority: 'Medium' }) },
      { name: 'High', count: await Task.countDocuments({ ...taskFilter, priority: 'High' }) },
      { name: 'Urgent', count: await Task.countDocuments({ ...taskFilter, priority: 'Urgent' }) },
    ];

    // Upcoming deadlines (within 7 days)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const upcomingDeadlines = await Task.find({
      ...taskFilter,
      status: { $ne: 'Completed' },
      dueDate: { $gte: now, $lte: nextWeek },
    })
      .populate('project', 'name')
      .populate('assignedTo', 'fullName email profilePicture')
      .sort({ dueDate: 1 })
      .limit(6);

    // Recent tasks
    const recentTasks = await Task.find(taskFilter)
      .populate('project', 'name')
      .populate('assignedTo', 'fullName email profilePicture title')
      .sort({ updatedAt: -1 })
      .limit(6);

    // Recent activities (role-scoped)
    const recentActivities = await ActivityLog.find(activityFilter)
      .populate('actor', 'fullName email profilePicture')
      .populate('project', 'name')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .limit(6);

    // Monthly completion trend data
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    const monthlyData = await Promise.all(
      months.map(async (m, idx) => {
        const start = new Date(currentYear, idx, 1);
        const end = new Date(currentYear, idx + 1, 0, 23, 59, 59);
        const approved = await Task.countDocuments({
          ...taskFilter,
          status: 'Completed',
          updatedAt: { $gte: start, $lte: end },
        });
        const reviewed = await Task.countDocuments({
          ...taskFilter,
          status: 'In Review',
          updatedAt: { $gte: start, $lte: end },
        });
        return {
          month: m,
          completed: approved,
          inReview: reviewed,
          name: m,
          approved,
          reviewed,
        };
      })
    );

    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return successResponse(res, 200, 'Dashboard overview loaded', {
      kpis: {
        totalProjects,
        activeProjects,
        completedProjects,
        totalTasks,
        pendingTasks,
        inProgressTasks,
        inReviewTasks,
        completedTasks,
        overdueTasks,
        completedThisWeek,
        completionRate: `${completionRate}%`,
      },
      charts: {
        statusBreakdown: statusCounts,
        priorityBreakdown: priorityCounts,
        monthlyCompletion: monthlyData,
      },
      upcomingDeadlines,
      recentTasks,
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed task statistics
// @route   GET /api/v1/dashboard/task-statistics
// @access  Private
const getTaskStatistics = async (req, res, next) => {
  try {
    const workspaceId = req.workspace._id;
    const isOwner = req.memberRole === 'Owner';
    const isManager = req.memberRole === 'Manager';

    let taskFilter = { workspace: workspaceId, isArchived: false };

    if (!isOwner) {
      if (isManager) {
        const managedProjects = await Project.find({
          workspace: workspaceId,
          $or: [{ manager: req.user._id }, { members: req.user._id }],
        }).select('_id');
        taskFilter.project = { $in: managedProjects.map((p) => p._id) };
      } else {
        taskFilter.assignedTo = req.user._id;
      }
    }

    const total = await Task.countDocuments(taskFilter);
    const completed = await Task.countDocuments({ ...taskFilter, status: 'Completed' });
    const inProgress = await Task.countDocuments({ ...taskFilter, status: 'In Progress' });
    const inReview = await Task.countDocuments({ ...taskFilter, status: 'In Review' });
    const todo = await Task.countDocuments({ ...taskFilter, status: 'To Do' });
    const overdue = await Task.countDocuments({
      ...taskFilter,
      status: { $ne: 'Completed' },
      dueDate: { $lt: new Date() },
    });

    return successResponse(res, 200, 'Task statistics retrieved', {
      total,
      completed,
      inProgress,
      inReview,
      todo,
      overdue,
      completionRate: total > 0 ? `${Math.round((completed / total) * 100)}%` : '0%',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed project statistics
// @route   GET /api/v1/dashboard/project-statistics
// @access  Private
const getProjectStatistics = async (req, res, next) => {
  try {
    const workspaceId = req.workspace._id;
    const isOwner = req.memberRole === 'Owner';
    const isManager = req.memberRole === 'Manager';

    let projectFilter = { workspace: workspaceId, isArchived: false };

    if (!isOwner) {
      if (isManager) {
        projectFilter.$or = [{ manager: req.user._id }, { members: req.user._id }];
      } else {
        projectFilter.members = req.user._id;
      }
    }

    const total = await Project.countDocuments(projectFilter);
    const active = await Project.countDocuments({
      ...projectFilter,
      status: { $in: ['Planning', 'In Progress'] },
    });
    const completed = await Project.countDocuments({
      ...projectFilter,
      status: 'Completed',
    });
    const onHold = await Project.countDocuments({
      ...projectFilter,
      status: 'On Hold',
    });

    return successResponse(res, 200, 'Project statistics retrieved', {
      total,
      active,
      completed,
      onHold,
    });
  } catch (error) {
    next(error);
  }
};

const Comment = require('../models/Comment');

const getNestedWorkspaceData = async (req, res, next) => {
  try {
    const workspaceId = req.workspace._id;
    const isOwner = req.memberRole === 'Owner';
    const isManager = req.memberRole === 'Manager';

    let projectFilter = { workspace: workspaceId, isArchived: false };
    let taskFilter = { workspace: workspaceId, isArchived: false };

    if (!isOwner && isManager) {
      const managedProjects = await Project.find({
        workspace: workspaceId,
        $or: [{ manager: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const pIds = managedProjects.map((p) => p._id);
      projectFilter._id = { $in: pIds };
      taskFilter.project = { $in: pIds };
    } else if (!isOwner && !isManager) {
      taskFilter.assignedTo = req.user._id;
      const memberProjects = await Project.find({
        workspace: workspaceId,
        members: req.user._id,
      }).select('_id');
      projectFilter._id = { $in: memberProjects.map((p) => p._id) };
    }

    const [members, projects, tasks, recentActivities] = await Promise.all([
      WorkspaceMember.find({ workspace: workspaceId, status: 'Active' })
        .populate('user', 'fullName email title profilePicture')
        .lean(),
      Project.find(projectFilter)
        .populate('manager', 'fullName email title')
        .populate('members', 'fullName email title')
        .sort({ createdAt: -1 })
        .lean(),
      Task.find(taskFilter)
        .populate('assignedTo', 'fullName email title')
        .populate('createdBy', 'fullName email')
        .sort({ createdAt: -1 })
        .lean(),
      ActivityLog.find({ workspace: workspaceId })
        .populate('actor', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const taskIds = tasks.map((t) => t._id);
    const comments = await Comment.find({ task: { $in: taskIds } })
      .populate('user', 'fullName email')
      .sort({ createdAt: 1 })
      .lean();

    const commentsByTask = {};
    for (const c of comments) {
      const tid = c.task.toString();
      if (!commentsByTask[tid]) commentsByTask[tid] = [];
      commentsByTask[tid].push(c);
    }

    const tasksByProject = {};
    for (const t of tasks) {
      const pid = t.project.toString();
      if (!tasksByProject[pid]) tasksByProject[pid] = [];
      tasksByProject[pid].push({
        ...t,
        comments: commentsByTask[t._id.toString()] || [],
      });
    }

    const nestedProjects = projects.map((p) => ({
      ...p,
      tasks: tasksByProject[p._id.toString()] || [],
    }));

    return successResponse(res, 200, 'Nested workspace data retrieved', {
      workspace: {
        _id: req.workspace._id,
        name: req.workspace.name,
        description: req.workspace.description,
        status: req.workspace.status,
        yourRole: req.memberRole,
      },
      summary: {
        totalMembers: members.length,
        totalProjects: projects.length,
        totalTasks: tasks.length,
        totalComments: comments.length,
      },
      members,
      projects: nestedProjects,
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardOverview,
  getTaskStatistics,
  getProjectStatistics,
  getNestedWorkspaceData,
};

