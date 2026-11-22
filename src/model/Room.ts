export class Room {
    id: number;
    name: string;
    capacity: number;
    min_age_months: number;
    max_age_months: number;

    constructor(id: number, name: string, capacity: number, min_age_months: number, max_age_months: number) {
        this.id = id;
        this.name = name;
        this.capacity = capacity;
        this.min_age_months = min_age_months;
        this.max_age_months = max_age_months;
    }
}
