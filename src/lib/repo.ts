export const REPO = 'https://github.com/web-sujal/Magpie'

/** A new issue with a question to answer already in it. */
export const FEEDBACK = `${REPO}/issues/new?${new URLSearchParams({
  title: 'Feedback: ',
  body: 'What annoyed you, or what did you miss?\n\n\nPhone or computer, and which browser?\n',
})}`
