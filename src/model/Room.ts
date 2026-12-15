import { CapacityRule } from "./CapacityRule";
import { Section } from "./Section";

export class Room {
    id: number;
    name: string;
    capacity: number;
    min_age_months: number;
    max_age_months: number;
    number_of_educators: number;
    is_waitlist: boolean;
    is_outlist: boolean;
    sections: Array<Section>;
    ratios: Array<CapacityRule>;

    constructor(
        id: number,
        name: string,
        capacity: number,
        min_age_months: number,
        max_age_months: number,
        number_of_educators: number,
        is_waitlist: boolean,
        is_outlist: boolean,
        sections: Array<Section>,
        rules: Array<CapacityRule>,
    ) {
        this.id = id;
        this.name = name;
        this.capacity = capacity;
        this.min_age_months = min_age_months;
        this.max_age_months = max_age_months;
        this.number_of_educators = number_of_educators;
        this.is_waitlist = is_waitlist;
        this.is_outlist = is_outlist;
        this.sections = sections;
        this.ratios = rules;
    }
}
