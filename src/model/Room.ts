class Room {
    id: number;
    name: string;
    capacity: number;
    min_age: number;
    max_age: number;

    constructor(id: number, name: string, capacity: number, min_age: number, max_age: number) {
        this.id = id;
        this.name = name;
        this.capacity = capacity;
        this.min_age = min_age;
        this.max_age = max_age;
    }
}
