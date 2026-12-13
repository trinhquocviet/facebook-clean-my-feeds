import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import { nf_getCollectionOfPosts } from '@/modules/detection/post-collector.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/post-collector', () => {
  const dom = createSharedDom();

  beforeEach(() => {
    dom.reset();
  });

  afterAll(() => {
    dom.cleanup();
  });

  it('returns posts when matching FeedUnit fallback selector ladder', () => {
    dom.setHTML(`
      <div role="feed">
        <h3 dir="auto">News Feed</h3>
        <div>
          <div data-pagelet="FeedUnit_1"><div><div><div><div id="post1"></div></div></div></div></div>
          <div data-pagelet="FeedUnit_2"><div><div><div><div id="post2"></div></div></div></div></div>
        </div>
      </div>
    `);

    const posts = nf_getCollectionOfPosts(dom.document);
    expect(posts.length).toBe(2);
    expect(posts[0].id).toBe('post1');
    expect(posts[1].id).toBe('post2');
  });

  it('detects customTag and queries 10 levels deep with custom selector', () => {
    dom.setHTML(`
      <div>
        <h3 dir="auto">News Feed</h3>
        <div>
          <div class="x1lliihq"></div>
          <ybrgmpsb-unlrhoua>
            <div><div><div><div><div><div><div><div><div><div id="customPost"></div></div></div></div></div></div></div></div></div></div>
          </ybrgmpsb-unlrhoua>
        </div>
      </div>
    `);

    const posts = nf_getCollectionOfPosts(dom.document);
    expect(posts.length).toBe(1);
    expect(posts[0].id).toBe('customPost');
  });
});
