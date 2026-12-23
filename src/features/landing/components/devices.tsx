import { LaptopShot, PhoneShots } from './device-shots'
import Field, { Heading, Lead } from './field'

const TOP = 'grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr] lg:items-end'

const Devices = () => (
  <>
    <Field className="overflow-x-clip bg-good-container text-on-good-container">
      <div className={TOP}>
        <Heading>Your week, all on one screen.</Heading>
        <Lead>Five days on top, Someday underneath. It opens at once and works with no internet. Light by day, dark when you want it.</Lead>
      </div>
      <LaptopShot />
    </Field>
    <Field className="overflow-x-clip bg-bg text-text">
      <div className={TOP}>
        <Heading>And all of it under your thumb.</Heading>
        <Lead className="text-text-muted">
          On the phone you swipe between days, flick a task away and feel each tick. Sign in to keep every device in step, and to be
          reminded when it’s time.
        </Lead>
      </div>
      <PhoneShots />
    </Field>
  </>
)

export default Devices
