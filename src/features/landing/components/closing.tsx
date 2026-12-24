import { InstallButton, StartButton } from './actions'
import { ReturningBird } from './bird'
import Field, { Heading, Lead } from './field'
import StarUs from './star-us'

const STEPS = [
  ['iPhone or iPad', 'In Safari, tap Share, then Add to Home Screen.'],
  ['Android', 'In Chrome, open the menu, then Add to Home screen.'],
  ['Computer', 'In Chrome or Edge, use the install icon in the address bar.'],
]

const Closing = () => (
  <Field className="overflow-x-clip bg-brand pb-12! text-on-brand">
    <div className="relative">
      <ReturningBird className="ml-auto w-40 max-lg:mb-3 lg:absolute lg:top-0 lg:right-0 lg:w-[430px]" />
      <Heading className="max-w-[11ch] text-[clamp(52px,8.2vw,96px)]!">So, what’s on for tomorrow?</Heading>
      <Lead className="mt-6">It’s free, and there’s nothing to set up. Open it and type the first thing that comes to mind.</Lead>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <StartButton />
        <InstallButton />
      </div>

      <dl id="install" className="mt-20 grid scroll-mt-10 gap-1 lg:mt-28 lg:grid-cols-3">
        {STEPS.map(([device, how]) => (
          <div
            key={device}
            className="rounded-[8px] bg-bg px-6 py-5 text-text first:rounded-t-[28px] last:rounded-b-[28px] lg:first:rounded-l-[28px] lg:first:rounded-tr-[8px] lg:last:rounded-r-[28px] lg:last:rounded-bl-[8px]"
          >
            <dt className="font-display text-[20px] font-bold">{device}</dt>
            <dd className="mt-1.5 max-w-[34ch] text-[16px] leading-snug font-medium">{how}</dd>
          </div>
        ))}
      </dl>
      <StarUs />
      <p className="mt-10 text-[15px] font-medium">Magpie, a calm daily planner.</p>
    </div>
  </Field>
)

export default Closing
