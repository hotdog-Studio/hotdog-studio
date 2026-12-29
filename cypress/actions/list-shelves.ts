// What a visitor does on a list's page.
import * as listPage from '../pages/list-shelves';
import type { ShelfPart } from '../pages/list-shelves';
import * as siteActions from './site';

export type ListPath = '/products' | '/side-projects' | '/photos';

export function visit(list: ListPath): void {
  siteActions.visit(list);
}

export function openEntry(name: string): void {
  listPage.entryLink(name).click();
}

/**
 * A click on what shows of one part of a shelf, with the page left where it is: the pointer goes to
 * that point of the shelf, and whatever lies on top there takes the click.
 */
export function clickShelf(name: string, part: ShelfPart): void {
  listPage.pointIn(name, part).then(({ x, y }) => {
    listPage.shelf(name).click(x, y, { scrollBehavior: false });
  });
}

export function focusEntry(name: string): void {
  listPage.entryLink(name).focus();
}

export function followLight(name: string): void {
  listPage.light(name).click();
}
