import { Octokit } from '@octokit/rest';
import { Repo } from './types.js';

export function mapGithubRepo(repo: any): Repo {
  return {
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description ?? '',
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    language: repo.language ?? null,
    stars: repo.stargazers_count ?? 0
  };
}

export async function resolveViewerUsername(token: string): Promise<string> {
  const octokit = new Octokit({ auth: token });
  return (await octokit.users.getAuthenticated()).data.login;
}

export async function fetchStarredRepos(token: string, username?: string): Promise<Repo[]> {
  const octokit = new Octokit({ auth: token });
  const user = username ?? (await octokit.users.getAuthenticated()).data.login;
  const raw = await octokit.paginate(octokit.activity.listReposStarredByUser, {
    username: user,
    per_page: 100,
    headers: { 'X-GitHub-Api-Version': '2022-11-28' }
  });
  return raw.map(mapGithubRepo);
}
