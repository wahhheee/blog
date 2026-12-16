import { getPosts } from '../lib/posts'

export async function GET() {
  const posts = await getPosts()
  return Response.json(posts.map(({ id, data }) => ({ id, title: data.title, date: data.date })))
}
