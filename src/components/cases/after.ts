/**
 * A length of time behind "after" or "in". Arabic has its own ending there for two of something:
 * two hours are "ساعتان", but after two hours is "بعد ساعتين". English stays as it is.
 */
export const after = (length: string) => length.replace(/(ثانيت|دقيقت|ساعت|يوم)ان/g, '$1ين');
