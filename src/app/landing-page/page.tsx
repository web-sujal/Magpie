import type { Metadata } from 'next'
import LandingPage from '@/features/landing/components/landing-page'

const title = 'Magpie, a calm daily planner'
const description = 'Type a task the way you’d say it and it lands on the right day. Free, works offline, no account needed.'

export const metadata: Metadata = { title, description, openGraph: { title, description, type: 'website' } }

const Page = () => <LandingPage />

export default Page
