// TypeScript file with types
interface User {
  name: string;
  age: number;
  email?: string;
}

type Status = "active" | "inactive" | "pending";

function greet(user: User): string {
  return `Hello, ${user.name}!`;
}

class UserManager<T extends User> {
  private users: T[] = [];

  addUser(user: T): void {
    this.users.push(user);
  }

  getUsers(): T[] {
    return [...this.users];
  }

  findByName(name: string): T | undefined {
    return this.users.find((u) => u.name === name);
  }
}

// Generic type constraint
function processData<T extends { id: number }>(items: T[]): number[] {
  return items.map((item) => item.id);
}

export { User, Status, greet, UserManager, processData };
