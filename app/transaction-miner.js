
const Transaction = require('../wallet/transaction');

class TransactionMiner{

    constructor({blockchain, transactionPool, wallet, pubsub}){
        this.blockchain = blockchain;
        this.transactionPool = transactionPool;
        this.wallet = wallet;
        this.pubsub = pubsub;
    }

    
    mineTransaction(){

        // get the transaction pool valid transaction
        const validTransactions = this.transactionPool.validTransactions();

        // generate the miner reward 
        validTransactions.push(
          Transaction.rewardTransaction({minerWallet: this.wallet})

        );

        // adds a blockchain consisting of these transactions to the blockchain
        this.blockchain.addBlock({data: validTransactions});

        // broadcast the updated blockchain
        this.pubsub.broadcastChain();

        // clear the pool
        this.transactionPool.clear();

    }
}

module.exports = TransactionMiner;