/** Adds up a list of numbers. An empty list adds up to 0. */
export function total(numbers: number[]): number {
  let sum = 0;
  for (let i = 0; i < numbers.length; i++) {
    sum += numbers[i];
  }
  return sum;
}
