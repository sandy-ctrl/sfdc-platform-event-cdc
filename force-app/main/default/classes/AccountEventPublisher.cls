public with sharing class AccountEventPublisher {
    @AuraEnabled(cacheable=true)
    public static list<account> getAccountsRecords(Integer pageNumber, Integer pageSize) {
        try {
            return [
                SELECT Id, Name, Phone, BillingCity, Type
                FROM Account
                LIMIT :pageSize
                OFFSET :((pageNumber - 1) * pageSize)
            ];
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }        
    }

    @auraEnabled(cacheable=true)
    public static Integer getTotalAccounts(){
        try {
            list<account> totalAcc = [SELECT Id, Name, BillingCity FROM account];
            return totalAcc.size();
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    @AuraEnabled
    public static void deleteAccounts(List<Id> accIds){
        try {
            delete [
                SELECT Id
                FROM Account
                WHERE Id IN :accIds
            ];
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    public static void AccountEventPublisher(String action, String recordId) {
        Account_Refresh__e evt = new Account_Refresh__e(
            Action_c__c = action,
            RecordId_c__c = recordId
        );
        
        Database.SaveResult sr = EventBus.publish(evt);
        System.debug('Platform Event Published: ' + sr.isSuccess());
        System.debug('Platform Event Published: ' + sr.getErrors());

    }
}