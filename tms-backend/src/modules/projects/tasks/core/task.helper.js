export const buildTaskUpdateData = data => {
  const updateData = {};

  if (data.title !== undefined) {
    updateData.title = data.title;
  }

  if (data.description !== undefined) {
    updateData.description = data.description;
  }

  if (data.priority !== undefined) {
    updateData.priority = data.priority;
  }

  if (data.dueDate !== undefined) {
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }

  if (data.assigneeId !== undefined) {
    if (data.assigneeId === null) {
      updateData.assignee = { disconnect: true };
    } else {
      updateData.assigneeId = data.assigneeId;
    }
  }

  if (data.position !== undefined) {
    updateData.position = data.position;
  }

  return updateData;
};
