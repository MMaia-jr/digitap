// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render} from '@testing-library/react';
import {HomeExploreAnchor} from '../../src/components/ActivityDiscoveryHeading';
afterEach(()=>{cleanup();vi.restoreAllMocks();document.documentElement.style.scrollPaddingTop='';});
it.each([129,215])('keeps native exploration clear of a %ipx visitor or authenticated header',height=>{
 vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(this:HTMLElement){return {height:this.tagName==='HEADER'?height:0,y:0,top:0,bottom:0,left:0,right:0,width:0,x:0,toJSON(){}};});
 document.documentElement.style.scrollPaddingTop='24px';
 const {container}=render(<><header>Navigation fixture</header><HomeExploreAnchor className="fixture">Public content</HomeExploreAnchor></>);
 const target=container.querySelector('#explorar') as HTMLElement;expect(target).not.toBeNull();expect(target.tabIndex).toBe(-1);expect(parseFloat(target.style.scrollMarginTop)).toBe(height);
});
