// Shared jest.mock('jspdf', ...) helper for generator tests.
//
// jsPDF attaches its drawing methods (text/addImage/save/...) as own
// instance properties created inside the constructor, not on
// jsPDF.prototype, so `jest.spyOn(jsPDF.prototype, 'text')` silently does
// nothing. This wraps the real jsPDF class so every instance it
// constructs gets its text/addImage/save spied immediately, before the
// generator under test starts calling them.
export const capturedPdfInstances: any[] = [];

jest.mock('jspdf', () => {
  const actual = jest.requireActual('jspdf');

  class SpyableJsPDF extends actual.jsPDF {
    constructor(...args: any[]) {
      super(...args);
      jest.spyOn(this, 'text');
      jest.spyOn(this, 'addImage').mockImplementation(() => this as any);
      jest.spyOn(this, 'save').mockImplementation(() => this as any);
      capturedPdfInstances.push(this);
    }
  }

  return { ...actual, jsPDF: SpyableJsPDF };
});
