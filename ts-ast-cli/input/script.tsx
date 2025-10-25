import React, { useState, useEffect } from 'react';

// TypeScript + JSX
interface WelcomeProps {
  name: string;
  age: number;
  onGreet?: () => void;
}

function Welcome({ name, age, onGreet }: WelcomeProps): JSX.Element {
  return (
    <div className="welcome">
      <h1>Hello, {name}!</h1>
      <p>You are {age} years old.</p>
      {onGreet && <button onClick={onGreet}>Greet</button>}
    </div>
  );
}

// Functional component with hooks
interface CounterProps {
  initialCount?: number;
}

const Counter: React.FC<CounterProps> = ({ initialCount = 0 }) => {
  const [count, setCount] = useState<number>(initialCount);

  useEffect(() => {
    console.log(`Count changed to: ${count}`);
  }, [count]);

  const increment = () => setCount(count + 1);
  const decrement = () => setCount(count - 1);

  return (
    <div className="counter">
      <p>Count: {count}</p>
      <button onClick={increment}>+</button>
      <button onClick={decrement}>-</button>
    </div>
  );
};

// Generic component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => JSX.Element;
}

function List<T>({ items, renderItem }: ListProps<T>): JSX.Element {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}

export { Welcome, Counter, List };
