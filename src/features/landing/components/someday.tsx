import Field, { Heading, Lead } from './field'
import SomedayLists from './someday-lists'

const Someday = () => (
  <Field className="overflow-x-clip bg-tertiary-container text-on-tertiary-container">
    <div className="grid items-start gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <SomedayLists />
      <div className="lg:sticky lg:top-24">
        <Heading>Someday is a real place.</Heading>
        <Lead className="mt-6">
          The trips, the books, the chair that wobbles. Put them on a list and stop carrying them around. When the right day comes along,
          drag one onto it.
        </Lead>
      </div>
    </div>
  </Field>
)

export default Someday
