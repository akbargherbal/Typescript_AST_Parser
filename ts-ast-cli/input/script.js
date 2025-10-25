// Simple JavaScript file
function greet(name) {
  return `Hello, ${name}!`;
}

const user = {
  name: "Alice",
  age: 30,
  sayHello() {
    console.log(greet(this.name));
  }
};

class Person {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }

  introduce() {
    return `I'm ${this.name}, ${this.age} years old.`;
  }
}

export { greet, user, Person };
