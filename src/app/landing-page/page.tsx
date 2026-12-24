import type { Metadata } from 'next'
import { TAGLINE } from '@/lib/site'
import LandingPage from '@/features/landing/components/landing-page'

export const metadata: Metadata = { title: TAGLINE }

const Page = () => <LandingPage />

export default Page
