trigger TriggerOnAccount on Account (after insert, after update, after delete) {
    list<account> allAcc = trigger.isDelete ? trigger.old : trigger.new;
    for(account eachAcc : allAcc){
        if(trigger.isInsert){
            AccountEventPublisher.AccountEventPublisher('insert', eachAcc.id);
        }
        if(trigger.isUpdate){
            AccountEventPublisher.AccountEventPublisher('update', eachAcc.id);
        }
        if(trigger.isDelete){
            AccountEventPublisher.AccountEventPublisher('delete', eachAcc.id);
        }
    }
}