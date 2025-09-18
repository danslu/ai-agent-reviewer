import { logger } from '../utils/logger';

type Task = () => Promise<void>;

export class TaskQueue {
  private readonly queue: Task[] = [];
  private running = false;

  public enqueue(task: Task): void {
    this.queue.push(task);
    void this.process();
  }

  private async process(): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;

    while (this.queue.length > 0) {
      const task = this.queue.shift();
      if (!task) {
        continue;
      }

      try {
        await task();
      } catch (error) {
        logger.error('Task execution failed', error);
      }
    }

    this.running = false;
  }
}
