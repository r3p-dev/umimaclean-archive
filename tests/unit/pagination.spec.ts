import { test } from '@japa/runner'
import { DEFAULT_PER_PAGE, parsePage, parsePerPage } from '#helpers/pagination'

test.group('Pagination helpers (D165)', () => {
  test('parsePerPage accepts 10, 25, 50 and falls back to 25 for everything else', ({ assert }) => {
    assert.equal(parsePerPage('10'), 10)
    assert.equal(parsePerPage(10), 10)
    assert.equal(parsePerPage('25'), 25)
    assert.equal(parsePerPage(25), 25)
    assert.equal(parsePerPage('50'), 50)
    assert.equal(parsePerPage(50), 50)

    assert.equal(parsePerPage(undefined), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage(null), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage(''), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage('15'), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage('100'), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage('abc'), DEFAULT_PER_PAGE)
    assert.equal(parsePerPage('-10'), DEFAULT_PER_PAGE)
  })

  test('parsePage accepts positive integers and falls back to 1', ({ assert }) => {
    assert.equal(parsePage('1'), 1)
    assert.equal(parsePage('3'), 3)
    assert.equal(parsePage(5), 5)
    assert.equal(parsePage(undefined), 1)
    assert.equal(parsePage('0'), 1)
    assert.equal(parsePage('-2'), 1)
    assert.equal(parsePage('2.5'), 1)
    assert.equal(parsePage('abc'), 1)
  })
})
