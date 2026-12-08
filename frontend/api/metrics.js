module.exports = function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ detail: "Method not allowed." });
  }
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  return res.status(200).json({
    projects_completed: 45,
    videos_delivered: 30,
    ai_workflows: 10,
    revenue_driven: 200,
  });
};
