import { Section } from "./Section";
import { Transition } from "./Transition";

export class Child {
    id: number;
    first_name: string;
    last_name: string;
    /** The child's birth date, in YYYY-mm-dd format.
     */
    birth_date_str: string;
    current_section?: Section;
    transition?: Transition;

    constructor(
        id: number,
        first_name: string,
        last_name: string,
        birth_date: Date,
        current_section?: Section,
        transition?: Transition,
    ) {
        this.id = id;
        this.first_name = first_name;
        this.last_name = last_name;
        this.birth_date_str = birth_date.toISOString().split("T")[0];
        this.current_section = current_section;
        this.transition = transition;
    }

    public get birth_date(): Date {
        return new Date(Date.parse(this.birth_date_str));
    }
}
