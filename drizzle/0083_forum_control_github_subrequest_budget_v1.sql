CREATE TABLE "forum_control_github_subrequest_budget" (
	"window_day" date PRIMARY KEY NOT NULL,
	"used" integer NOT NULL,
	CONSTRAINT "forum_control_github_subrequest_budget_used_check" CHECK ("forum_control_github_subrequest_budget"."used" between 1 and 1000)
);
