import { LIMITS } from './types'

/** A name as it is saved: single spaces, no empty lines, and its line breaks kept. */
export const tidyText = (text: string) =>
  text
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n\s*/g, '\n')
    .trim()
    .slice(0, LIMITS.taskText)

/** What a pasted list has before each item: "- ", "• ", "1. ", "[ ] ", "- [x] ". */
const MARKER = /^\s*(?:[-*+•◦▪‣·–—]\s+|\d{1,3}[.)]\s+)?(?:(?:\[[ xX]?\]|[☐☑✓✔])\s*)?/
const ONLY_A_RULE = /^[-–—_=*•\s]*$/

export type Line = { text: string; /** Where it begins in the whole text. */ start: number }

/** The lines that would each be a task, without their list markers. Empty lines and rules ("---") are left out. */
export const splitLines = (input: string): Line[] => {
  let at = 0
  return input.split('\n').flatMap((raw) => {
    const skip = MARKER.exec(raw)![0].length
    const line = { text: raw.slice(skip), start: at + skip }
    at += raw.length + 1
    return ONLY_A_RULE.test(line.text) ? [] : [line]
  })
}
