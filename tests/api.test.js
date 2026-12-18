import {test} from 'node:test';import assert from 'node:assert/strict';import {normalizeAddress,filterWorkshops,request} from '../src/api.js';
test('address',()=>{assert.equal(normalizeAddress(' localhost:8000/ '),'http://localhost:8000');assert.throws(()=>normalizeAddress(''));assert.throws(()=>normalizeAddress('http://a:b@host'));});
test('filter',()=>{const items=[{title:'Лепка',description:'Глина',category:'Арт',available:1,date:'2099-01-01'},{title:'Торт',description:'Крем',category:'Кухня',available:0,date:'2099-01-01'}];assert.equal(filterWorkshops(items,'глина',false).length,1);assert.equal(filterWorkshops(items,'',true).length,1);assert.equal(filterWorkshops(items,'нет',false).length,0);});
test('request and error',async(t)=>{t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'http://localhost:8000/bookings');assert.equal(options.method,'POST');return new Response(JSON.stringify({detail:'Нет мест'}),{status:409});});await assert.rejects(request('localhost:8000','/bookings','POST',{}),/Нет мест/);});
test('Поиск без учёта регистра', () => {
    const items = [
        {
            title: 'Гончарное дело',
            description: 'Работа с глиной',
            category: 'Творчество',
            available: 5,
            date: '2099-01-01'
        }
    ];

    const result = filterWorkshops(
        items,
        'ГОНЧАРНОЕ',
        false
    );

    assert.equal(result.length, 1);
});