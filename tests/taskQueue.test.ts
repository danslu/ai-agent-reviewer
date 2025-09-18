import { describe, expect, it } from 'vitest';

import { TaskQueue } from '../src/workers/taskQueue';

describe('TaskQueue', () => {
  it('executes tasks sequentially', async () => {
    const queue = new TaskQueue();
    const order: number[] = [];

    queue.enqueue(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push(1);
    });

    queue.enqueue(async () => {
      order.push(2);
    });

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(order).toEqual([1, 2]);
  });
});
