
const Block = require('./Block');

const hexToBinary = require('hex-to-binary');

const {GENESIS_DATA, MINE_RATE} = require('../config');
const cryptoHash = require('../util/crypto-hash');



describe('Block', () =>{
    const timestamp = 2000;
    const lastHash = 'foo-hash';
    const hash = 'bar-hash';
    const data = ['blockchain', 'data'];
    const nonce =1 ;
    const difficulty = 1;
    const block = new Block({ timestamp, lastHash,hash,data, nonce, difficulty});

    it('hast a timestampe,lasthash,hash and a data property', () =>{
        expect(block.timestamp).toEqual(timestamp);
        expect(block.lastHash).toEqual(lastHash);
        expect(block.hash).toEqual(hash);
        expect(block.data).toEqual(data);
        expect(block.nonce).toEqual(nonce);
        expect(block.difficulty).toEqual(difficulty);
    });


    describe('gensis(}', () =>{
        const gensisBlock = Block.genesis();


        it('returns a Block instance', ()=>{
            expect(gensisBlock instanceof Block).toBe(true);
        });

        it('returns genesis data', ()=>{
            expect(gensisBlock).toEqual(GENESIS_DATA);

        });


    });

    describe('minedBlock()', ()=>{
        const lastBlock = Block.genesis();
        const data = 'mined data';
        const minedBlock = Block.minedBlock({ lastBlock, data});

        it('returns a block instance', ()=>{
            expect(minedBlock instanceof Block).toBe(true);

        });

        it('set the last hash to be the hash of the lastblock', ()=>{
            expect(minedBlock.lastHash).toEqual(lastBlock.hash);

        });

        it('sets the data', ()=>{
            expect(minedBlock.data).toEqual(data);

        });

        it('sets a timestamp', ()=>{
            expect(minedBlock.timestamp).not.toEqual(undefined);

        });

        it('creats a proper SHA256 has based on the proper inputs', ()=>{
            expect(minedBlock.hash)
            .toEqual(
                cryptoHash(minedBlock.timestamp, 
                    minedBlock.nonce, 
                    minedBlock.difficulty, 
                    minedBlock.lastHash, 
                    minedBlock.data));

        });

        it('set a hash that matches the diffucility criteria ', ()=>{
            expect(hexToBinary(minedBlock.hash).substring(0,minedBlock.difficulty))
            .toEqual('0'.repeat(minedBlock.difficulty));

        });

        it('adjust diffucilty',()=>{
            const possibleResults = [lastBlock.difficulty+1,lastBlock.difficulty-1];

            expect(possibleResults.includes(minedBlock.difficulty)).toBe(true);

        });

    });

    describe('adjustDifficutly()', ()=>{
        it('raises the difficutly for a quickly mined block',()=>{
            expect(Block.adjustDifficulty({
                originalBlock: block,
                timestamp: block.timestamp + MINE_RATE - 100,
            })).toEqual(block.difficulty+1);

        });

        it('lowers the difficutly for a slowely mined block',()=>{
            expect(Block.adjustDifficulty({
                originalBlock: block,
                timestamp: block.timestamp + MINE_RATE + 100,
            })).toEqual(block.difficulty-1);

        });

        it('has a lower limit of 1',()=>{
            block.difficulty= -1;

            expect(Block.adjustDifficulty({originalBlock: block})).toEqual(1);

        });

    });

});