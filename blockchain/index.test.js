
const Blockchain = require('./index');
const Block = require('./Block');
const cryptoHash = require('../util/crypto-hash');
const Wallet = require('../wallet');
const Transaction = require('../wallet/transaction');

describe('Blockchain', () =>{
    let blockchain, newChain, originalChain, errorMock;

    beforeEach(() =>{
        errorMock = jest.fn();
        blockchain = new Blockchain();
        newChain = new Blockchain();

        originalChain = blockchain.chain;
        global.console.error = errorMock;
    });

    it('contains a chain Array instance', ()=>{
        expect(blockchain.chain instanceof Array).toBe(true);

    });

    it('Starts with the genesis block', ()=>{
        expect(blockchain.chain[0]).toEqual(Block.genesis());

    });

    it('Adds a new block to the chain', ()=>{
        const newData = 'foo bar';
        blockchain.addBlock({data: newData});

        expect(blockchain.chain[blockchain.chain.length-1].data).toEqual(newData);

    });

    describe('is validChain()',() =>{
        describe('when the chain does not start with the genesis block',() =>{

            

            it('return false',()=>{
                blockchain.chain[0] = {data: 'fake-genesis'};

                expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
            });

        });

        describe('when the chain start with the genesis block and has mutiple blocks', ()=>{

            beforeEach(() =>{
                blockchain.addBlock({data: 'Bears'});
                blockchain.addBlock({data: 'Beets'});
                blockchain.addBlock({data: 'Battle'});
            });
            describe('and the lastHash reference has changed', () =>{
                it('return false',() =>{

                    blockchain.chain[2].lastHash = 'broken-lastHash';

                    expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
                });

            });

            describe('when a chain has a block with an invalid field', () =>{
                it('return false',() =>{

                    blockchain.chain[2].data = 'bad-data';

                    expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
                });
            });

            describe('when a chain contains a block with a jumped dificutly',()=>{
                it('return false',()=>{
                    const lastBlock = blockchain.chain[blockchain.chain.length -1];
                    const lastHash = lastBlock.hash;
                    const timestamp = Date.now();
                    const nonce = 0;
                    const data = [];
                    const difficulty = lastBlock.difficulty -3;

                    const hash = cryptoHash(timestamp,lastHash,difficulty,nonce,data);

                    const badBlock = new Block({timestamp,lastHash,hash,nonce,difficulty,data});

                    blockchain.chain.push(badBlock);

                    expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);

                });

            });

            describe('when the chain does not have any invalid block', () =>{
                it('return true',() =>{


                    expect(Blockchain.isValidChain(blockchain.chain)).toBe(true);
                });

            });

        });


    });


    describe("replaceChain()", ()=>{
        let logMock;

        beforeEach(()=>{
            logMock = jest.fn();
            global.console.log = logMock;

        });

        describe('when the new chain is not longer', ()=>{

            beforeEach(()=>{
                newChain.chain[0] = {new:'chain'};
                blockchain.replaceChain(newChain.chain);

            });
            it('does not replace the chain',()=>{
        
                expect(blockchain.chain).toEqual(originalChain);
            });

            it('logs an error', ()=>{
                expect(errorMock).toHaveBeenCalled();

            });

        });

        describe('when the new chain is longer', ()=>{

            beforeEach(() =>{
                newChain.addBlock({data: 'Bears'});
                newChain.addBlock({data: 'Beets'});
                newChain.addBlock({data: 'Battle'});
            });
            
            describe('when the chain is invalid',()=>{

                beforeEach(()=>{
                    newChain.chain[2].hash = 'some-fake-hash';
                    blockchain.replaceChain(newChain.chain);

                });

                it('does not replace the chain',()=>{
    
                    expect(blockchain.chain).toEqual(originalChain);
                });

                it('logs an error', ()=>{
                expect(errorMock).toHaveBeenCalled();

            });
                
            });

            describe('when the chain is valid',()=>{

                beforeEach(()=>{
                    blockchain.replaceChain(newChain.chain);
                });
                it('replaces the chain',()=>{
                    
                    expect(blockchain.chain).toEqual(newChain.chain);

                });

                it('logs about the chain replacement',()=>{
                    expect(logMock).toHaveBeenCalled();
                })
            });

        });

        describe('validTransactionData()',()=>{
            it('calls validTransactionData()',()=>{
                const validTransactionDataMock = jest.fn();


                blockchain.validTransactionData = validTransactionDataMock;

                newChain.addBlock({data: 'foo'});

                blockchain.replaceChain(newChain.chain,true);


                expect(validTransactionDataMock).toHaveBeenCalled();

            });

        });

    });

    describe('validTransactionData()', ()=>{
        let transaction,rewardTransaction,wallet;

        beforeEach(()=>{
            wallet = new Wallet();
            transaction = wallet.createTransaction({recipient: 'foo-address',amount: 65});
            rewardTransaction = Transaction.rewardTransaction({minerWallet: wallet});

        });

        describe('and the transaction is valid', ()=>{
            it('returns true', ()=>{
                newChain.addBlock({ data: [transaction, rewardTransaction]});

                expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(true);
                expect(errorMock).not.toHaveBeenCalled();
            });

        });

        describe('and the transaction data has mutiple rewards', ()=>{
            it('returns false and logs an error',()=>{
                newChain.addBlock({data: [transaction,rewardTransaction,rewardTransaction]});
                expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(false);
                expect(errorMock).toHaveBeenCalled();
            });

        });

        describe('and the transaction data has at least one malformed outputMap', ()=>{

            describe('and the transaction is not a reward transaction',()=>{
                it('returns false and logs an error',()=>{
                    transaction.outputMap[wallet.publicKey] = 999999;

                    newChain.addBlock({data: [transaction,rewardTransaction]});
                    expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(false);
                    expect(errorMock).toHaveBeenCalled();
                });
            });


            describe('and the transaction is a reward transaction', ()=>{
                it('returns false and logs an error',()=>{
                    rewardTransaction.outputMap[wallet.publicKey] = 999999;

                    newChain.addBlock({data: [transaction,rewardTransaction]});
                    expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(false);
                    expect(errorMock).toHaveBeenCalled();
                });
            });


            describe('and the transaction data has at least one malformed input',()=>{
                it('returns false and logs an error',()=>{
                    wallet.balance = 9000;

                    const evilOutPutMap = {
                        [wallet.publicKey]: 8900,
                        fooRecipient: 100
                    };

                    const evilTransaction = {
                        input:{
                            timestamp: Date.now(),
                            amount: wallet.balance,
                            address: wallet.publicKey,
                            signature: wallet.sign(evilOutPutMap)
                        },
                        outputMap: evilOutPutMap
                    }

                    newChain.addBlock({ data: [evilTransaction,rewardTransaction]});
                    expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(false);
                    expect(errorMock).toHaveBeenCalled();
                });
            });

            describe('and the block contains mutiple identical transactions',()=>{
                it('returns false and logs an error',()=>{
                    newChain.addBlock({
                        data: [transaction,transaction,transaction,rewardTransaction]
                    });

                    expect(blockchain.validTransactionData({chain: newChain.chain})).toBe(false);
                    expect(errorMock).toHaveBeenCalled();
                });

            });
        });



    });

});