// What the page and the scene tell each other. loaded: 0 to 1. go: the astronaut may set off. rate: how fast it plays (1 = as rehearsed). time: seconds played. skip: begin with the finished picture.
// near: 0 = the desert, 1 = beside the numbers. on: 0 = the numbers, 1 = behind the service cards. lifts: how many pixels the last two cards still lie below their place
export const walk = { loaded: 0.04, go: false, rate: 1, time: 0, skip: false, near: 0, on: 0, lifts: [0, 0] };
