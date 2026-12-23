import CheckIn from './check-in'
import Closing from './closing'
import Devices from './devices'
import Extras from './extras'
import Hero from './hero'
import Keyboard from './keyboard'
import Midnight from './midnight'
import Phrases from './phrases'
import SmoothScroll from './smooth-scroll'
import Someday from './someday'
import ToTop from './to-top'

/** One idea per colour. Each field slides over the one before it with the app's round top corners. */
const LandingPage = () => (
  <main id="top" className="overflow-x-clip bg-bg">
    <SmoothScroll />
    <Hero />
    <Phrases />
    <Keyboard />
    <Midnight />
    <Someday />
    <CheckIn />
    <Devices />
    <Extras />
    <Closing />
    <ToTop />
  </main>
)

export default LandingPage
