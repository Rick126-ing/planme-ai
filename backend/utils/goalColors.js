const GOAL_COLORS = [
  "red",
  "yellow",
  "green",
  "blue",
  "purple",
  "cyan",
  "orange",
  "pink",
];

function getGoalColorByIndex(index) {
  return GOAL_COLORS[index % GOAL_COLORS.length];
}

async function getNextGoalColor(pool, userId) {
  const result = await pool.query(
    `
    SELECT COUNT(*)::int AS count
    FROM goals
    WHERE user_id = $1
    `,
    [userId]
  );

  const count = result.rows[0]?.count || 0;

  return getGoalColorByIndex(count);
}

module.exports = {
  GOAL_COLORS,
  getGoalColorByIndex,
  getNextGoalColor,
};