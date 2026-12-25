/** Six clients, in their own words. Shown on the home page and Selling. */
export type Story = {
  name: string;
  what: string;
  home?: string;
  quote: string;
  detail: string;
};

export const stories: Story[] = [
  {
    name: 'Ines and Tobias Marrow',
    what: 'Bought in Orchard Bank',
    home: 'quince-street',
    quote:
      'Rosalind told us the damp in the yard wall would cost four thousand to fix. The survey said three thousand eight hundred.',
    detail:
      'They had lost two houses to faster buyers. The third had a drawn plan, a list of faults and a price that already allowed for them, so they offered the same day.'
  },
  {
    name: 'Caspian Oyelaran',
    what: 'Sold in Tollgate',
    home: 'exchange-place',
    quote:
      'I wanted to hide the ceiling beam. She put it in the first line. The buyer was an engineer and loved it.',
    detail: 'On the market for 19 days, eleven viewings, sold for the asking price.'
  },
  {
    name: 'Wilhelmina Dray',
    what: 'Sold in Lantern Hill',
    home: 'signal-steps',
    quote:
      'I was 81 and there were 94 steps. She found the person who would buy it and the flat with a lift I moved to.',
    detail: 'Both moves happened on one Thursday, with the same van.'
  },
  {
    name: 'Joaquim Ferro',
    what: 'Rents in Tollgate',
    home: 'the-exchange-tower',
    quote:
      'The sun slider was right. I get light on my desk until ten past eleven, and I plan my mornings around it.',
    detail: 'Moved from another city and rented after one viewing and the floor plan.'
  },
  {
    name: 'Mairead and Sol Lindqvist',
    what: 'Bought in Upper Fallow',
    home: 'bracken-lodge',
    quote:
      'She walked the boundary with us in the rain and showed us which fence was ours to mend.',
    detail: 'Six months of looking, one offer, and a shared track with written terms.'
  },
  {
    name: 'Teodor Balint',
    what: 'Let his flat on Customs Walk',
    home: 'customs-walk',
    quote:
      'Three viewings, all with people who could actually afford it and wanted to stay.',
    detail: 'Let in eight days to a tenant who has since renewed twice.'
  }
];
